import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createStoryContext } from './story-data.js';
import { CHARACTER_INTROS, CHOICE_STAGE_CUES, CLUES, HOTSPOTS, SCENE_CHARACTERS, SPEAKERS, TR_HOTSPOTS } from './quest-meta.js';
import { parseDialogueBlocks, resolveChoiceStageCue, resolveHotspotMedia } from './engine.js';
import {
  DEFAULT_REQUIRED_ENDINGS,
  formatReportRu,
  validateCurrentStory,
  validateStory,
} from './story-validator.js';

function makeBaseStory(overrides = {}) {
  return {
    G: {
      start: { i: 'img1', t: ['Начало'], c: [['Идти дальше', 'mid']] },
      mid: { i: 'img2', t: ['Середина'], c: [['К финалу', 'end1']] },
      end1: { i: 'img3', t: ['Финал'], e: 6 },
    },
    TR: {
      'start>mid': ['img2', 'Переход в середину.'],
    },
    FN: {
      end1: ['Первый финал', 'Описание первого финала'],
    },
    PH: {
      img1: '1.jpg',
      img2: '2.jpg',
      img3: '3.jpg',
    },
    ...overrides,
  };
}

test('1. корректный граф проходит валидацию без ошибок и предупреждений', () => {
  const result = validateStory(makeBaseStory(), {
    startId: 'start',
    requiredEndings: ['end1'],
  });
  assert.equal(result.ok, true);
  assert.equal(result.stats.errorCount, 0);
  assert.equal(result.stats.warningCount, 0);
  assert.deepEqual(result.reachability.reachable, ['start', 'mid', 'end1']);
  assert.deepEqual(result.reachability.unreachable, []);
  assert.equal(result.endings[0].graphReachability, 'reachable');
});

test('2. отсутствующая ссылка на сцену фиксируется как ошибка', () => {
  const data = makeBaseStory();
  data.G.mid.c = [['В никуда', 'deleted_scene']];
  const result = validateStory(data, {
    startId: 'start',
    requiredEndings: ['end1'],
  });
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((e) => e.code === 'missing-target' && e.to === 'deleted_scene'));
});

test('3. недостижимая сцена определяется корректно и не считается фатальной ошибкой', () => {
  const data = makeBaseStory();
  data.G.orphan = { i: 'img1', t: ['Изолированная сцена'], c: [['К финалу', 'end1']] };
  const result = validateStory(data, {
    startId: 'start',
    requiredEndings: ['end1'],
  });
  assert.equal(result.ok, true);
  assert.deepEqual(result.reachability.unreachable, ['orphan']);
  assert.ok(result.warnings.some((w) => w.code === 'unreachable-scenes'));
});

test('4. циклические переходы корректно детектируются и не ломают BFS', () => {
  const data = makeBaseStory();
  data.G.mid.c = [
    ['Повторить сцену', 'mid'],
    ['Вернуться в начало', 'start'],
    ['К финалу', 'end1'],
  ];
  const result = validateStory(data, {
    startId: 'start',
    requiredEndings: ['end1'],
  });
  assert.equal(result.ok, true);
  assert.ok(result.stats.cycleCount >= 2);
  assert.ok(result.reachability.cycles.some((c) => c.join('->') === 'mid->mid'));
  assert.deepEqual(result.reachability.unreachable, []);
});

test('5. несколько путей к одной сцене учитываются в multiPathScenes', () => {
  const data = {
    G: {
      start: {
        t: ['Старт'],
        c: [
          ['Путь А', 'pathA'],
          ['Путь Б', 'pathB'],
        ],
      },
      pathA: { t: ['А'], c: [['Встреча', 'merge']] },
      pathB: { t: ['Б'], c: [['Встреча', 'merge']] },
      merge: { t: ['Схождение'], c: [['Финал', 'end1']] },
      end1: { t: ['Финал'], e: 6 },
    },
    TR: {},
    FN: { end1: ['Финал', 'Оба пути ведут сюда'] },
  };
  const result = validateStory(data, {
    startId: 'start',
    requiredEndings: ['end1'],
  });
  assert.equal(result.ok, true);
  const merge = result.reachability.multiPathScenes.find((s) => s.id === 'merge');
  assert.ok(merge);
  assert.equal(merge.sourceCount, 2);
  assert.deepEqual(merge.sources.sort(), ['pathA', 'pathB']);
});

test('6. условный переход c[5] отделяется от безусловной достижимости', () => {
  const data = {
    G: {
      start: {
        t: ['Старт'],
        c: [
          ['Обычный путь', 'end1'],
          ['Тайный путь', 'secret', 'wit', '', 'Открыта дверь', 'compass'],
        ],
      },
      secret: { t: ['Тайная комната'], c: [['Назад', 'end1']] },
      end1: { t: ['Финал'], e: 6 },
    },
    TR: {},
    FN: { end1: ['Финал', 'Описание'] },
  };
  const result = validateStory(data, {
    startId: 'start',
    requiredEndings: ['end1'],
  });
  assert.equal(result.ok, true);
  assert.ok(result.reachability.reachable.includes('start'));
  assert.ok(result.reachability.reachable.includes('end1'));
  assert.ok(result.reachability.conditional.some((c) => c.id === 'secret'));
  const condEdge = result.transitions.find((t) => t.from === 'start' && t.to === 'secret');
  assert.equal(condEdge.type, 'choice-conditional');
  assert.equal(condEdge.condition, 'compass');
});

test('7. переходы TR проверяются по ключам, значениям и отсутствующим целям', () => {
  const data = makeBaseStory();
  data.TR['mid>ghost'] = ['img2', 'Битая цель TR'];
  data.TR['bad_key'] = ['img2', 'Неверный формат ключа'];
  data.TR['start>end1'] = ['missing_img', 'Нет такого прямого перехода'];
  const result = validateStory(data, {
    startId: 'start',
    requiredEndings: ['end1'],
  });
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((e) => e.code === 'missing-tr-target' && e.trKey === 'mid>ghost'));
  assert.ok(result.errors.some((e) => e.code === 'invalid-tr-key' && e.trKey === 'bad_key'));
  assert.ok(result.warnings.some((w) => w.code === 'unused-tr-entry' && w.trKey === 'start>end1'));
  assert.ok(result.warnings.some((w) => w.code === 'missing-tr-image-key' && w.trKey === 'start>end1'));
});

test('8. отсутствующий финал в FN или в G фиксируется как ошибка', () => {
  const data = makeBaseStory();
  data.FN.ghostEnd = ['Призрачный финал', 'Нет сцены в G'];
  const result = validateStory(data, {
    startId: 'start',
    requiredEndings: ['end1', 'missingFromFN', 'ghostEnd'],
  });
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((e) => e.code === 'missing-ending-in-fn' && e.endingId === 'missingFromFN'));
  assert.ok(result.errors.some((e) => e.code === 'missing-ending-scene' && e.endingId === 'ghostEnd'));
});

test('9. некорректная структура выбора детектируется и стат/флаг не путаются с целью', () => {
  const data = makeBaseStory();
  data.G.start.c = [
    ['Нормальный выбор с полным кортежем', 'mid', 'wit', 'u_flag', 'Последствие', 'cond', () => {
      throw new Error('Коллбэк c[6] не должен выполняться!');
    }],
    ['Слишком короткий выбор'],
    ['', 'mid'],
    ['Неверный тип цели', 42],
  ];
  const result = validateStory(data, {
    startId: 'start',
    requiredEndings: ['end1'],
  });
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((e) => e.code === 'invalid-choice-tuple'));
  assert.ok(result.errors.some((e) => e.code === 'invalid-choice-label'));
  assert.ok(result.errors.some((e) => e.code === 'invalid-target'));
  assert.ok(!result.errors.some((e) => e.to === 'wit' || e.to === 'u_flag' || e.to === 'cond'));
});

test('10. специальные и динамические переходы не считаются ложной ошибкой несуществующей сцены', () => {
  const data = {
    G: {
      start: {
        t: ['Старт'],
        c: function () {
          const dynTarget = () => (globalThis.flag ? 'win' : 'lose');
          return [
            ['Действие', dynTarget, '', '', '', '', () => { throw new Error('Не запускать!'); }],
          ];
        },
      },
      mystery: {
        t: ['Загадочный узел'],
        c: function (picker) {
          return [['Случайный портал', picker.resolve()]];
        },
      },
      win: { t: ['Победа'], e: 6 },
      lose: { t: ['Поражение'], e: 6 },
    },
    TR: {},
    FN: {
      win: ['Победа', 'Описание'],
      lose: ['Поражение', 'Описание'],
    },
  };
  const result = validateStory(data, {
    startId: 'start',
    requiredEndings: ['win', 'lose'],
  });
  assert.equal(result.ok, true);
  assert.equal(result.stats.errorCount, 0);
  assert.ok(result.reachability.conditional.some((c) => c.id === 'win'));
  assert.ok(result.reachability.conditional.some((c) => c.id === 'lose'));
  assert.ok(result.warnings.some((w) => w.code === 'indeterminate-dynamic-transition'));
  assert.ok(result.manualReview.length >= 1);
  // Неразобранная ветка в mystery не должна ложно помечать ошибку
  assert.ok(result.transitions.some((t) => t.from === 'mystery' && t.status === 'indeterminate'));
});

test('валидация реального сюжета не имеет структурных ошибок и не трогает localStorage', () => {
  const originalDesc = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {
    get() {
      throw new Error('localStorage не должен вызываться валидатором');
    },
    configurable: true,
  });

  try {
    const result = validateCurrentStory();
    assert.equal(result.ok, true);
    assert.equal(result.stats.sceneCount, 77);
    assert.equal(result.stats.trCount, 31); // +TR["pr1b>pr2"] добавлен в Блоке №6
    assert.equal(result.stats.endingCount, 6);
    assert.equal(result.stats.errorCount, 0);
    assert.equal(result.stats.unreachableCount, 0);
    assert.equal(result.stats.indeterminateCount, 0);
    assert.deepEqual(
      result.endings.map((e) => e.id).sort(),
      [...DEFAULT_REQUIRED_ENDINGS].sort(),
    );
    const report = formatReportRu(result);
    assert.match(report, /## 1\. Общая статистика/);
    assert.match(report, /## 5\. Финалы \(FN\)/);
    assert.match(report, /## 7\. Ограничения статического анализа/);
  } finally {
    if (originalDesc) {
      Object.defineProperty(globalThis, 'localStorage', originalDesc);
    } else {
      delete globalThis.localStorage;
    }
  }
});

test('CLI поддерживает --json и завершается с кодом 0 при отсутствии структурных ошибок', () => {
  const stdout = execFileSync(process.execPath, ['game/story-validator.js', '--json'], {
    encoding: 'utf8',
  });
  const parsed = JSON.parse(stdout);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.stats.sceneCount, 77);
  assert.equal(parsed.stats.errorCount, 0);
});

test('сцена первой встречи с профессором Вейл (vale_meet) встроена корректно', () => {
  const story = createStoryContext();
  const { G, TR, PH, LOC, DAY, LESSON_SCRIPT } = story;

  assert.ok(G.vale_meet, 'Узел G.vale_meet должен существовать');
  assert.equal(G.vale_meet.i, 'classroom_vale_door');
  assert.equal(PH.classroom_vale_door, 'classroom_vale_door.jpg');
  assert.equal(PH.classroom_clean, 'classroom_clean_retouched.jpg');
  assert.equal(PH.morning_corridor_students, 'morning_corridor_students.jpg');
  assert.equal(PH.classroom_to_library, 'classroom_to_library.jpg');

  const imgDir = path.resolve('Изображения');
  assert.ok(fs.existsSync(path.join(imgDir, 'classroom_vale_door.jpg')), 'classroom_vale_door.jpg должен существовать в Изображения/');
  assert.ok(fs.existsSync(path.join(imgDir, 'classroom_clean_retouched.jpg')), 'classroom_clean_retouched.jpg должен существовать в Изображения/');
  assert.ok(fs.existsSync(path.join(imgDir, 'morning_corridor_students.jpg')), 'morning_corridor_students.jpg должен существовать в Изображения/');
  assert.ok(fs.existsSync(path.join(imgDir, 'classroom_to_library.jpg')), 'classroom_to_library.jpg должен существовать в Изображения/');

  // Маршрут corridor -> vale_meet -> class0 без пустой интерлюдии
  assert.deepEqual(G.corridor.c, [['Идти на первый урок', 'vale_meet']]);
  assert.deepEqual(G.vale_meet.c, [['Войти в класс', 'class0']]);
  assert.ok(TR['corridor>vale_meet'], 'TR["corridor>vale_meet"] должен существовать');
  assert.equal(TR['corridor>vale_meet'][0], 'magic_classroom_door'); // обновлено в Блоке №7 (исходный morning_corridor_students.jpg сохранён)
  assert.equal(TR['corridor>class0'], undefined, 'Старый TR["corridor>class0"] должен быть перенесён, а не продублирован');
  assert.equal(TR['vale_meet>class0'], undefined, 'Лишняя пустая интерлюдия TR["vale_meet>class0"] должна быть удалена');
  assert.ok(
    G.class0.t.some((line) => line.includes('направляется через зал к высокой резной кафедре')),
    'Смысл приглашения и перехода к кафедре должен сохраняться в class0'
  );

  // Обе обязательные реплики Вейл в vale_meet присутствуют и распознаются как диалоги
  assert.ok(G.vale_meet.t.some((line) => line.includes('магия не любит спешки. Особенно когда спешит тот, кто ещё не понял, что делает')));
  assert.ok(G.vale_meet.t.some((line) => line.includes('любопытство я приветствую. Именно оно иногда приводит к открытиям. А иногда — к необходимости объясняться с директором')));
  const valeMeetBlocks = parseDialogueBlocks(G.vale_meet.t, 'Кай', SPEAKERS);
  assert.equal(valeMeetBlocks.filter((b) => b.type === 'dialogue' && b.avatarKey === 'av_vale.jpg').length, 2);

  // Карточка знакомства перенесена на vale_meet и не дублируется в class0
  const valeIntros = CHARACTER_INTROS.filter((ch) => ch.id === 'vale');
  assert.equal(valeIntros.length, 1);
  assert.deepEqual(valeIntros[0].scenes, ['vale_meet']);
  assert.ok(!valeIntros[0].scenes.includes('class0'));

  // Все 5 интерактивных действий G.class0.x достижимы через HOTSPOTS.class0 без дублей и имеют непустой текст
  const class0Pins = HOTSPOTS.class0.filter((p) => p.xIdx !== undefined);
  assert.equal(class0Pins.length, 5);
  assert.equal(G.class0.x.length, 5);
  class0Pins.forEach((pin) => {
    const entry = G.class0.x[pin.xIdx];
    assert.ok(Array.isArray(entry), `HOTSPOTS.class0 "${pin.label}" ссылается на несуществующий G.class0.x[${pin.xIdx}]`);
    assert.ok(typeof entry[0] === 'string' && entry[0].trim().length > 0, `G.class0.x[${pin.xIdx}][0] должен быть непустым`);
    assert.ok(typeof entry[1] === 'string' && entry[1].trim().length > 0, `G.class0.x[${pin.xIdx}][1] должен быть непустым`);
    if (entry[2]) {
      assert.ok(typeof entry[4] === 'string' && entry[4].trim().length > 0, `G.class0.x[${pin.xIdx}][4] (текст получения предмета) должен быть непустым`);
    }
  });
  const class0PinIdxs = class0Pins.map((p) => p.xIdx).sort((a, b) => a - b);
  assert.deepEqual(class0PinIdxs, [0, 1, 2, 3, 4]);
  assert.equal(new Set(class0PinIdxs).size, class0PinIdxs.length);

  // Единая визуальная постановка VALE_CLASS_LAYER в class0, lesson и lesson2
  assert.ok(SCENE_CHARACTERS.class0, 'class0 должен быть в SCENE_CHARACTERS');
  assert.strictEqual(SCENE_CHARACTERS.lesson, SCENE_CHARACTERS.class0);
  assert.strictEqual(SCENE_CHARACTERS.lesson2, SCENE_CHARACTERS.class0);
  assert.equal(SCENE_CHARACTERS.class0.bgFile, 'classroom_transfig_fixed.jpg');
  assert.equal(SCENE_CHARACTERS.class0.sprite, 'char_vale.png');

  // Утверждённые реплики lesson и lesson2 из единого LESSON_SCRIPT, распознаваемые как диалоги
  assert.ok(LESSON_SCRIPT?.lesson && LESSON_SCRIPT?.lesson2);
  assert.ok(LESSON_SCRIPT.lesson.intro.includes('Не пытайтесь заставить предмет стать другим. Сначала поймите, чем он является сейчас.'));
  assert.ok(LESSON_SCRIPT.lesson.eye.includes('Спичка с ушком? Хм. Не совсем то, что требовалось… но, признаюсь, весьма изобретательно.'));
  assert.ok(LESSON_SCRIPT.lesson.success.includes('Вот теперь лучше. Видите? Иногда разница между ошибкой и открытием заключается всего в одном движении.'));
  assert.ok(G.lesson.t.includes(LESSON_SCRIPT.lesson.intro));
  assert.ok(G.lesson.t.includes(LESSON_SCRIPT.lesson.eye));
  const lessonDialogue = parseDialogueBlocks(
    [LESSON_SCRIPT.lesson.intro, LESSON_SCRIPT.lesson.eye, LESSON_SCRIPT.lesson.success, LESSON_SCRIPT.lesson.braveDone, LESSON_SCRIPT.lesson.cunningDone],
    'Кай',
    SPEAKERS
  );
  assert.equal(lessonDialogue.length, 5);
  assert.ok(lessonDialogue.every((b) => b.type === 'dialogue' && b.avatarKey === 'av_vale.jpg'));

  assert.ok(LESSON_SCRIPT.lesson2.darknessLine.includes('Не пугайтесь темноты. Она не всегда означает, что света больше нет. Иногда это просто возможность заметить его появление.'));
  assert.ok(LESSON_SCRIPT.lesson2.ancientLine.includes('Заклинание «Люмина» старше многих книг в этой библиотеке. И, поверьте, некоторые книги здесь помнят больше своих читателей.'));
  assert.ok(LESSON_SCRIPT.lesson2.afterWandLine.includes('Прекрасно. Запомните это ощущение. Не яркость света, а то мгновение, когда вы впервые поняли, что способны его создать.'));
  assert.ok(LESSON_SCRIPT.lesson2.observationLine.includes('У вас хорошая наблюдательность. Постарайтесь её не растерять. В Эйдеморе она порой оказывается полезнее самой сильной палочки.'));
  assert.ok(G.lesson2.t.includes(LESSON_SCRIPT.lesson2.darknessLine));
  assert.ok(G.lesson2.t.includes(LESSON_SCRIPT.lesson2.ancientLine));
  assert.ok(G.lesson2.t.includes(LESSON_SCRIPT.lesson2.howToLine));
  const lesson2Dialogue = parseDialogueBlocks(
    [LESSON_SCRIPT.lesson2.darknessLine, LESSON_SCRIPT.lesson2.ancientLine, LESSON_SCRIPT.lesson2.howToLine, LESSON_SCRIPT.lesson2.afterWandLine, LESSON_SCRIPT.lesson2.observationLine],
    'Кай',
    SPEAKERS
  );
  assert.equal(lesson2Dialogue.length, 5);
  assert.ok(lesson2Dialogue.every((b) => b.type === 'dialogue' && b.avatarKey === 'av_vale.jpg'));

  // Практика палочки в lesson2 существует
  assert.ok(Array.isArray(G.lesson2.x) && G.lesson2.x.length >= 1);
  assert.ok(G.lesson2.x[0][0].includes('Попробовать с палочкой'));

  // Существующие уроки, выходы с галереей classroom_to_library и сцена с соперником сохранены
  assert.equal(G.class0.i, 'classroom_vale');
  assert.deepEqual(G.class0.c, [['Занять место за партой', 'lesson']]);
  assert.equal(G.lesson.i, 'classroom_vale');
  assert.equal(G.lesson.c.length, 4);
  assert.equal(G.lesson2.i, 'classroom_vale');
  assert.equal(G.lesson2.c.length, 4);
  assert.ok(G.lesson.c.every((choice) => choice[1] === 'lesson2'));
  assert.ok(G.lesson2.c.every((choice) => choice[1] === 'lib0'));
  assert.ok(TR['lesson>lib0']);
  assert.equal(TR['lesson>lib0'][0], 'classroom_to_library');
  assert.equal(TR['lesson2>lib0'][0], 'classroom_to_library');
  assert.equal(TR['lesson2>lib0'], TR['lesson>lib0']);
  assert.ok(TR['r4>dlg3']);
  assert.equal(TR['r4>dlg3'][0], 'lesson');

  // Заголовки LOC и дата DAY на всём маршруте
  assert.equal(LOC.corridor?.[1], 'Коридор замка');
  assert.equal(LOC.vale_meet?.[1], 'Класс трансфигурации (перед дверями)');
  assert.equal(LOC.class0?.[1], 'Класс трансфигурации');
  assert.equal(LOC.lesson?.[1], 'Класс трансфигурации');
  assert.equal(LOC.lesson2?.[1], 'Класс трансфигурации');
  assert.equal(DAY.vale_meet, '2 сентября, среда');
  assert.equal(DAY.class0, '2 сентября, среда');
  assert.equal(DAY.lesson, '2 сентября, среда');
  assert.equal(DAY.lesson2, '2 сентября, среда');
});

test('блок 1: очистка переходов TR, fallback p0>p1, утренние e_*>r1 и защита от перехвата pendingChoiceCue', () => {
  const { TR, PH } = createStoryContext();
  const appSrc = fs.readFileSync('game/app.js', 'utf8');

  // 1. pr2>p0 использует отдельную переходную иллюстрацию дороги к вокзалу (блок 6), PH.station сохранён
  assert.equal(TR['pr2>p0'][0], 'departure_to_station');
  assert.equal(PH[TR['pr2>p0'][0]], 'departure_to_station.jpg');
  assert.equal(PH.station, 'station.jpg');
  assert.ok(!appSrc.includes("tk === 'pr2>p0'"), 'Избыточное переопределение tk === pr2>p0 должно быть удалено из app.js');

  // 2. p0>p1 имеет fallback platform_trolley (platform_trolley.jpg), а не platform.jpg
  assert.equal(TR['p0>p1'][0], 'platform_trolley');
  assert.equal(PH[TR['p0>p1'][0]], 'platform_trolley.jpg');
  assert.ok(fs.existsSync(path.resolve('Изображения', 'platform_trolley.jpg')));
  assert.ok(!Object.values(TR).some((entry) => entry[0] === 'p1'), 'Ни один TR не должен ссылаться на старый ключ p1');

  // 3. PILLAR_PASSAGE_MONTAGE сохраняет прежний состав и порядок из 4 изображений
  const montageMatch = appSrc.match(/const PILLAR_PASSAGE_MONTAGE = \[([\s\S]*?)\];/);
  assert.ok(montageMatch, 'PILLAR_PASSAGE_MONTAGE должен существовать в game/app.js');
  const montageFiles = [...montageMatch[1].matchAll(/file:\s*'([^']+)'/g)].map((m) => m[1]);
  assert.deepEqual(montageFiles, [
    'pillar_approach.jpg',
    'pillar_sprint.jpg',
    'pillar_portal.jpg',
    'platform_trolley.jpg',
  ]);

  // 4. Все четыре утренних перехода e_*>r1 используют courtyard_arch (courtyard_arch.jpg)
  for (const key of ['e_deal>r1', 'e_friends>r1', 'e_seal>r1', 'e_duel>r1']) {
    assert.equal(TR[key][0], 'courtyard_arch', `${key} должен использовать courtyard_arch`);
    assert.equal(PH[TR[key][0]], 'courtyard_arch.jpg');
    assert.ok(fs.existsSync(path.resolve('Изображения', 'courtyard_arch.jpg')));
  }

  // 5. Ночной castle_eidemor.jpg продолжает использоваться через STAGE_FILE_OVERRIDES для ночных переходов/сцен
  assert.equal(TR['train>castle'][0], 'castle');
  assert.equal(PH.castle, 'castle.jpg');
  assert.match(appSrc, /'castle\.jpg':\s*'castle_eidemor\.jpg'/);

  // 6. Переход library>fl7 указывает на fl7 (seventh.jpeg), а ветка TR в showScene не подменяется pendingChoiceCue
  assert.equal(TR['library>fl7'][0], 'fl7');
  assert.equal(PH[TR['library>fl7'][0]], 'seventh.jpeg');
  const trBranch = appSrc.match(/if \(tr && S\.tb !== id && !isRestore\) \{([\s\S]*?)hotspotLayer\.innerHTML/);
  assert.ok(trBranch, 'Ветка TR в showScene должна присутствовать');
  assert.ok(trBranch[1].includes('pendingChoiceCue = null;'));
  assert.ok(!trBranch[1].includes('pendingChoiceCue?.file'), 'pendingChoiceCue не должен перехватывать фон TR');
  assert.ok(!trBranch[1].includes('renderStageFile(pendingChoiceCue'));

  // 7. Крупный план library_note.jpg доступен при непосредственном осмотре записки в библиотеке
  const notePin = HOTSPOTS.library.find((pin) => pin.label === 'Записка на столе');
  assert.ok(notePin, 'Точка осмотра «Записка на столе» должна существовать в HOTSPOTS.library');
  assert.deepEqual(resolveHotspotMedia(notePin, CLUES), {
    file: 'library_note.jpg',
    caption: 'Сложенная записка',
  });

  // 8. CHOICE_STAGE_CUES и ветка крупных планов внутри обычных сцен (не TR) сохранены
  assert.deepEqual(resolveChoiceStageCue('Распечатать конверт', CHOICE_STAGE_CUES), {
    file: 'eidemor_letter.jpg',
    caption: 'Письмо с гербом четырёх зверей',
  });
  assert.deepEqual(resolveChoiceStageCue('Осмотреть записку внимательно', CHOICE_STAGE_CUES), {
    file: 'library_note.jpg',
    caption: 'Сложенная записка',
  });
  assert.deepEqual(resolveChoiceStageCue('Подойти к портрету', CHOICE_STAGE_CUES), {
    file: 'rama7.jpg',
    caption: 'Портрет на седьмом этаже',
  });
  assert.ok(appSrc.includes('else if (pendingChoiceCue?.file && !isRestore)'), 'Обычные крупные планы CHOICE_STAGE_CUES должны сохраняться');
});

function readJpegDimensions(filePath) {
  const buf = fs.readFileSync(filePath);
  assert.equal(buf[0], 0xff, `${filePath} должен начинаться с маркера JPEG`);
  assert.equal(buf[1], 0xd8, `${filePath} должен иметь JPEG SOI`);
  let offset = 2;
  while (offset + 8 < buf.length) {
    if (buf[offset] !== 0xff) {
      offset++;
      continue;
    }
    const marker = buf[offset + 1];
    if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
      return {
        height: buf.readUInt16BE(offset + 5),
        width: buf.readUInt16BE(offset + 7),
      };
    }
    if (marker === 0xd8 || marker === 0xd9) {
      offset += 2;
    } else {
      offset += 2 + buf.readUInt16BE(offset + 2);
    }
  }
  throw new Error(`Не удалось определить размеры JPEG: ${filePath}`);
}

test('блок 2: три новые переходные иллюстрации (1376×768 JPEG) подключены к s2>c2a, castle>gate и p2>comp', () => {
  const { G, TR, PH } = createStoryContext();

  const expected = [
    ['s2>c2a', 'ice_passage_descent', 'ice_passage_descent.jpg', 'stairs'],
    ['castle>gate', 'castle_gate_landing', 'castle_gate_landing.jpg', 'gate'],
    ['p2>comp', 'train_boarding_transition', 'train_boarding_transition.jpg', 'train'],
  ];

  for (const [trKey, phKey, fileName, oldKey] of expected) {
    assert.equal(TR[trKey][0], phKey, `TR["${trKey}"] должен ссылаться на "${phKey}"`);
    assert.notEqual(TR[trKey][0], oldKey, `TR["${trKey}"] больше не должен использовать старый ключ "${oldKey}"`);
    assert.equal(PH[phKey], fileName, `PH["${phKey}"] должен указывать на "${fileName}"`);
    const fullPath = path.resolve('Изображения', fileName);
    assert.ok(fs.existsSync(fullPath), `Файл ${fullPath} должен существовать`);
    assert.deepEqual(readJpegDimensions(fullPath), { width: 1376, height: 768 }, `${fileName} должен быть строго 1376×768`);
  }

  // Старые ключи, файлы и использующие их сцены сохранены без изменений
  assert.equal(PH.stairs, 'stairs.jpg');
  assert.equal(PH.gate, 'gate.jpg');
  assert.equal(PH.train, 'train.jpg');
  assert.equal(G.c2l.i, 'ice_stairs_clean'); // обновлено в Блоке №7 (исходный stairs.jpg сохранён)
  assert.equal(G.gate.i, 'gate');
  assert.ok(fs.existsSync(path.resolve('Изображения', 'stairs.jpg')));
  assert.ok(fs.existsSync(path.resolve('Изображения', 'gate.jpg')));
  assert.ok(fs.existsSync(path.resolve('Изображения', 'train.jpg')));

  // Счётчики не содержат дублей ключей (с учётом TR["pr1b>pr2"] из блока 6)
  assert.equal(Object.keys(TR).length, 31);
});

test('блок 3: staircase_to_dorm.jpg (hall>dorm и dlg2>dorm) и autumn_eidemor.jpg (fin2>v1), строго 1376×768 JPEG', () => {
  const { G, TR, PH } = createStoryContext();

  // Оба перехода к спальне используют один и тот же новый ключ staircase_to_dorm
  assert.equal(TR['hall>dorm'][0], 'staircase_to_dorm');
  assert.equal(TR['dlg2>dorm'][0], 'staircase_to_dorm');
  assert.strictEqual(TR['dlg2>dorm'], TR['hall>dorm']);
  assert.equal(PH.staircase_to_dorm, 'staircase_to_dorm.jpg');
  const stairPath = path.resolve('Изображения', 'staircase_to_dorm.jpg');
  assert.ok(fs.existsSync(stairPath));
  assert.deepEqual(readJpegDimensions(stairPath), { width: 1376, height: 768 });

  // Переход fin2>v1 использует autumn_eidemor.jpg
  assert.equal(TR['fin2>v1'][0], 'autumn_eidemor');
  assert.equal(PH.autumn_eidemor, 'autumn_eidemor.jpg');
  const autumnPath = path.resolve('Изображения', 'autumn_eidemor.jpg');
  assert.ok(fs.existsSync(autumnPath));
  assert.deepEqual(readJpegDimensions(autumnPath), { width: 1376, height: 768 });

  // Старые ключи, файлы и сцены сохранены без изменений
  assert.equal(PH.dorm, 'dorm.jpg');
  assert.equal(PH.castle, 'castle.jpg');
  assert.equal(G.dorm.i, 'dorm');
  assert.equal(G.v1.i, 'castle');
  assert.equal(TR['dorm>night'][0], 'dorm');
  assert.equal(TR['train>castle'][0], 'castle');
  for (const img of ['great_hall.jpg', 'dorm.jpg', 'castle_eidemor.jpg', 'lake_dawn_eidemor.jpg', 'morning_corridor_students.jpg']) {
    assert.ok(fs.existsSync(path.resolve('Изображения', img)), `${img} должен сохраняться`);
  }

  // Без дублирующих ключей в TR (с учётом TR["pr1b>pr2"] из блока 6)
  assert.equal(Object.keys(TR).length, 31);
});

test('блок 4: night_corridor_passage.jpg (night>corridor, 1376×768 JPEG) и сохранность library>fl7 (seventh.jpeg)', () => {
  const { G, TR, PH } = createStoryContext();

  // night>corridor подключён к новой иллюстрации 1376×768 JPEG
  assert.equal(TR['night>corridor'][0], 'night_corridor_passage');
  assert.equal(PH.night_corridor_passage, 'night_corridor_passage.jpg');
  const nightPassPath = path.resolve('Изображения', 'night_corridor_passage.jpg');
  assert.ok(fs.existsSync(nightPassPath));
  assert.deepEqual(readJpegDimensions(nightPassPath), { width: 1376, height: 768 });

  // Старый ключ night и файл corridor.jpg сохранены и используются остальными сценами
  assert.equal(PH.night, 'corridor.jpg');
  assert.equal(G.night.i, 'night');
  assert.equal(G.corridor.i, 'night');
  assert.ok(fs.existsSync(path.resolve('Изображения', 'corridor.jpg')));

  // Переход library>fl7 и седьмая улика сохранены без изменений
  assert.equal(TR['library>fl7'][0], 'fl7');
  assert.equal(PH.fl7, 'seventh.jpeg');
  assert.equal(G.fl7.i, 'fl7');
  assert.ok(fs.existsSync(path.resolve('Изображения', 'seventh.jpeg')));
  assert.ok(fs.existsSync(path.resolve('Изображения', 'library_note.jpg')));
  const notePin = HOTSPOTS.library.find((pin) => pin.label === 'Записка на столе');
  assert.ok(notePin);
  assert.deepEqual(resolveHotspotMedia(notePin, CLUES), {
    file: 'library_note.jpg',
    caption: 'Сложенная записка',
  });

  // Без дублей ключей (с учётом TR["pr1b>pr2"] из блока 6)
  assert.equal(Object.keys(TR).length, 31);
});

test('блок 5: duel_hall_entrance.jpg (r2>r3, 1376×768 JPEG) и неизменность зала дуэлей и слоёв Марека', () => {
  const { G, TR, PH } = createStoryContext();

  // r2>r3 использует новую переходную иллюстрацию порога зала дуэлей 1376×768 JPEG
  assert.equal(TR['r2>r3'][0], 'duel_hall_entrance');
  assert.equal(PH.duel_hall_entrance, 'duel_hall_entrance.jpg');
  const entrancePath = path.resolve('Изображения', 'duel_hall_entrance.jpg');
  assert.ok(fs.existsSync(entrancePath));
  assert.deepEqual(readJpegDimensions(entrancePath), { width: 1376, height: 768 });

  // Существующие ключи, сцены и переходы зала дуэлей сохранены без изменений
  assert.equal(PH.duel_hall, 'duel_hall.jpg');
  assert.equal(PH.duel_hall_marek_r3, 'duel_hall_marek_r3.jpg');
  assert.equal(PH.duel_hall_marek_duel, 'duel_hall_marek_duel.jpg');
  assert.equal(TR['dlg3x>d0'][0], 'duel_hall');
  assert.equal(TR['r4>dlg3'][0], 'lesson');
  assert.equal(TR['r5>r6'][0], 'owlery_stairs');
  assert.equal(G.r3.i, 'duel_hall_marek_r3');
  assert.equal(G.r4.i, 'duel_hall_training');
  assert.equal(G.d0.i, 'duel_hall_marek_duel');
  assert.equal(G.duel.i, 'duel_hall_marek_duel');
  assert.equal(G.dw.i, 'duel_hall_marek_r3');
  assert.equal(G.dl.i, 'duel_hall_marek_duel');
  assert.equal(G.r5.i, 'hall');
  for (const img of ['duel_hall.jpg', 'duel_hall_marek_r3.jpg', 'duel_hall_marek_duel.jpg', 'char_marek_r3.png', 'char_marek_duel.png']) {
    assert.ok(fs.existsSync(path.resolve('Изображения', img)), `${img} должен сохраняться`);
  }

  // Настройки SCENE_CHARACTERS для Марека не затронуты
  const qmSrc = fs.readFileSync('game/quest-meta.js', 'utf8');
  assert.match(qmSrc, /r3:\s*\{[\s\S]*?bgFile:\s*'duel_hall\.jpg'[\s\S]*?sprite:\s*'char_marek_r3\.png'[\s\S]*?anchorXPct:\s*50\.8/);
  assert.match(qmSrc, /d0:\s*\{[\s\S]*?bgFile:\s*'duel_hall\.jpg'[\s\S]*?sprite:\s*'char_marek_duel\.png'[\s\S]*?anchorXPct:\s*64\.5/);
  assert.match(qmSrc, /duel:\s*\{[\s\S]*?bgFile:\s*'duel_hall\.jpg'[\s\S]*?sprite:\s*'char_marek_duel\.png'[\s\S]*?hideWhenBoss:\s*true/);
  assert.match(qmSrc, /dw:\s*\{[\s\S]*?bgFile:\s*'duel_hall\.jpg'[\s\S]*?sprite:\s*'char_marek_r3\.png'/);
  assert.match(qmSrc, /dl:\s*\{[\s\S]*?bgFile:\s*'duel_hall\.jpg'[\s\S]*?sprite:\s*'char_marek_duel\.png'/);

  // Без дублей ключей (с учётом TR["pr1b>pr2"] из блока 6)
  assert.equal(Object.keys(TR).length, 31);
});

test('блок 6: проверка всех 11 исправлений (переходы, hotspot-ы, неподвижные лестницы, без спойлера, персонажи, манекен, рама)', () => {
  const { G, TR, TR_LOC, PH, DS, TW } = createStoryContext();

  // Все новые изображения блока 6 существуют и строго 1376×768 JPEG
  const newFiles = [
    ['alley_to_wand_shop', 'alley_to_wand_shop.jpg'],
    ['wand_shop_entrance', 'wand_shop_entrance.jpg'],
    ['departure_to_station', 'departure_to_station.jpg'],
    ['seventh_stairs_note', 'seventh_stairs_note.jpg'],
    ['classroom_transfig_fixed', 'classroom_transfig_fixed.jpg'],
    ['library_with_librarian', 'library_with_librarian.jpg'],
    ['courtyard_arch_violet', 'courtyard_arch_violet.jpg'],
    ['duel_hall_training', 'duel_hall_training.jpg'],
    ['training_glove_mannequin', 'training_glove_mannequin.jpg'],
    ['falling_frame_gallery', 'falling_frame_gallery.jpg'],
  ];
  for (const [phKey, fileName] of newFiles) {
    assert.equal(PH[phKey], fileName, `PH["${phKey}"] должен указывать на ${fileName}`);
    const p = path.resolve('Изображения', fileName);
    assert.ok(fs.existsSync(p), `${fileName} должен существовать`);
    assert.deepEqual(readJpegDimensions(p), { width: 1376, height: 768 }, `${fileName} должен быть 1376×768`);
  }

  // Задачи 1 и 2: переходы pr1b>pr2 (с интерактивной дверью лавки) и pr2>p0 и заголовки TR_LOC
  assert.equal(TR['pr1b>pr2'][0], 'wand_shop_entrance');
  assert.equal(TR_HOTSPOTS['pr1b>pr2'].length, 1);
  assert.equal(TR_HOTSPOTS['pr1b>pr2'][0].label, 'Войти в лавку');
  assert.equal(TR_HOTSPOTS['pr1b>pr2'][0].action, 'enter');
  assert.equal(TR_HOTSPOTS['pr1b>pr2'][0].revealLabel, true);
  assert.deepEqual([TR_HOTSPOTS['pr1b>pr2'][0].x, TR_HOTSPOTS['pr1b>pr2'][0].y], [42.5, 66.0]);
  assert.equal(TR['pr2>p0'][0], 'departure_to_station');
  assert.equal(TR_LOC['pr1b>pr2'], 'Переулок у лавки палочек');
  assert.equal(TR_LOC['pr2>p0'], 'Сборы и дорога на вокзал');
  assert.equal(G.pr1b.i, 'kitchen_agata');
  assert.equal(G.pr2.i, 'shop');
  assert.equal(G.p0.i, 'station');

  // Задача 3: каменный кабан на столбе ворот (не в небе)
  assert.equal(HOTSPOTS.gate[0].x, 40.5);
  assert.equal(HOTSPOTS.gate[0].y, 60);

  // Задача 4: согласованная концепция мира (лестницы неподвижные, нет говорящих не-Орвин портретов)
  const sdSrc = fs.readFileSync('game/story-data.js', 'utf8');
  const qmSrc = fs.readFileSync('game/quest-meta.js', 'utf8');
  for (const forbidden of [
    'меняют ступени местами',
    'Портреты зевают',
    'складываются в нужный маршрут',
    'Зарисовать движение лестниц',
    'Лестницы пытаются вас запутать',
    'не меняют маршрут',
    'Мальчик в раме на миг подмигивает',
    'говорит голосом профессора Вейл',
    'Лестницы замка меняют маршрут',
  ]) {
    assert.ok(!sdSrc.includes(forbidden), `Старый текст "${forbidden}" не должен оставаться в story-data.js`);
    assert.ok(!qmSrc.includes(forbidden), `Старый текст "${forbidden}" не должен оставаться в quest-meta.js`);
  }
  assert.ok(DS['схема лестниц'].includes('семи пролётов'));
  assert.ok(TW['схема лестниц'].includes('неподвижен'));

  // Задача 5: улика «Седьмая лестница» без спойлера лестницы c2l (в Блоке №7 c2l переключён на чистый ice_stairs_clean)
  assert.equal(CLUES.clue_stairs_rule.image, 'seventh_stairs_note.jpg');
  assert.notEqual(CLUES.clue_stairs_rule.image, 'stairs.jpg');
  assert.equal(G.c2l.i, 'ice_stairs_clean');

  // Задача 6: класс трансфигурации — шишка на подоконнике, сова на шкафу и реплика Вейл
  const conePin = HOTSPOTS.class0.find((p) => p.label === 'Лиловая шишка');
  const owlPin = HOTSPOTS.class0.find((p) => p.label === 'Сова на шкафу');
  assert.deepEqual([conePin.x, conePin.y], [22.3, 42.5]);
  assert.deepEqual([owlPin.x, owlPin.y], [73.5, 26.5]);
  const valeBlocks = parseDialogueBlocks(G.class0.x[3][1].split('\n'), 'Кай', SPEAKERS);
  assert.ok(valeBlocks.some((b) => b.type === 'dialogue' && b.speaker === 'Профессор Вейл' && b.avatarKey === 'av_vale.jpg'));

  // Задача 7: библиотекарь виден в lib0 и library
  assert.equal(G.lib0.i, 'library_with_librarian');
  assert.equal(G.library.i, 'library_with_librarian');

  // Задача 8: узор на раме Орвина — на нижней планке
  const runePin = HOTSPOTS.portrait.find((p) => p.label === 'Узор на раме');
  assert.deepEqual([runePin.x, runePin.y], [50, 86]);

  // Задача 9: Вайолет на скамье под аркой в r1 и r2
  assert.equal(G.r1.i, 'courtyard_arch_violet');
  assert.equal(G.r2.i, 'courtyard_arch_violet');

  // Задача 10: перчатка в манекене на r4
  assert.equal(G.r4.i, 'duel_hall_training');
  assert.equal(HOTSPOTS.r4[0].x, 83.5);
  assert.equal(HOTSPOTS.r4[0].y, 56.5);
  assert.equal(HOTSPOTS.r4[0].stageImage, 'training_glove_mannequin.jpg');

  // Задача 11: галерея портретов — полноценная картина в раме с медальоном под ней
  assert.equal(CLUES.clue_falling_frame.image, 'falling_frame_gallery.jpg');
  const framePin = HOTSPOTS.c2g.find((p) => p.label === 'Последняя рама');
  assert.equal(framePin.stageImage, 'falling_frame_gallery.jpg');
  assert.deepEqual([framePin.x, framePin.y], [52, 52]);
});

test('блок 7: двор под аркой (Вайолет/Кай), чистая ледяная лестница c2l и волшебная дверь расписания', () => {
  const { G, TR, PH } = createStoryContext();
  const appSrc = fs.readFileSync(path.resolve('game/app.js'), 'utf8');

  // Все 3 новые иллюстрации Блока №7 существуют и строго 1376×768 JPEG
  const block7Files = [
    ['courtyard_arch_kai', 'courtyard_arch_kai.jpg'],
    ['ice_stairs_clean', 'ice_stairs_clean.jpg'],
    ['magic_classroom_door', 'magic_classroom_door.jpg'],
  ];
  for (const [phKey, fileName] of block7Files) {
    assert.equal(PH[phKey], fileName, `PH["${phKey}"] должен указывать на ${fileName}`);
    const p = path.resolve('Изображения', fileName);
    assert.ok(fs.existsSync(p), `${fileName} должен существовать`);
    assert.deepEqual(readJpegDimensions(p), { width: 1376, height: 768 }, `${fileName} должен быть 1376×768`);
  }

  // Старые ресурсы сохранены
  for (const [oldKey, oldFile] of [
    ['courtyard_arch_violet', 'courtyard_arch_violet.jpg'],
    ['stairs', 'stairs.jpg'],
    ['morning_corridor_students', 'morning_corridor_students.jpg'],
  ]) {
    assert.equal(PH[oldKey], oldFile);
    assert.ok(fs.existsSync(path.resolve('Изображения', oldFile)));
  }

  // Задача 1: Вайолет/Кай во дворе r1/r2 и согласованный род в G.r2
  assert.ok(appSrc.includes("r1: { m: 'courtyard_arch_violet.jpg', f: 'courtyard_arch_kai.jpg' }"));
  assert.ok(appSrc.includes("r2: { m: 'courtyard_arch_violet.jpg', f: 'courtyard_arch_kai.jpg' }"));
  assert.ok(G.r2.x[0][1].includes('Тих{ая|ий}.'));

  // Задача 2: чистая ледяная лестница в c2l
  assert.equal(G.c2l.i, 'ice_stairs_clean');

  // Задача 3: волшебная дверь расписания на corridor>vale_meet
  assert.equal(TR['corridor>vale_meet'][0], 'magic_classroom_door');
  assert.ok(TR['corridor>vale_meet'][1].includes('неподвижные'));
  assert.ok(TR['corridor>vale_meet'][1].includes('расписанию'));
  assert.equal(TR_HOTSPOTS['corridor>vale_meet'].length, 1);
  assert.equal(TR_HOTSPOTS['corridor>vale_meet'][0].action, 'inspect');
  assert.equal(TR_HOTSPOTS['corridor>vale_meet'][0].label, 'Планка расписания');
  assert.deepEqual([TR_HOTSPOTS['corridor>vale_meet'][0].x, TR_HOTSPOTS['corridor>vale_meet'][0].y], [13.8, 50.0]);
});



