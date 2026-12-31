import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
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
    assert.equal(result.stats.sceneCount, 76);
    assert.equal(result.stats.trCount, 30);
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
  assert.equal(parsed.stats.sceneCount, 76);
  assert.equal(parsed.stats.errorCount, 0);
});
