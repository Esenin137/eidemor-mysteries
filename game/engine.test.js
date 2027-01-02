import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeSkillOdds,
  evaluateSkillRoll,
  parseDialogueBlocks,
  getAvailableDeductions,
  tryCombineClues,
  pickEnemyIntent,
  resolveDuelTurn,
  checkBoarPuzzle,
  checkMelodyStep,
  SEAL_TARGET_SEQUENCE,
  computeQuestProgress,
  getNewCharacterIntros,
  resolveHotspotMedia,
  resolveChoiceStageCue,
  advanceIntroQueue,
  resolveLessonClosingLine,
  shouldShowLesson2ObservationPraise,
  isLuminaUnlocked,
} from './engine.js';

test('computeSkillOdds calculates exact 2d6 probabilities', () => {
  assert.equal(computeSkillOdds(2, 0), 100);
  assert.equal(computeSkillOdds(7, 0), 58); // 21/36 = 58.33%
  assert.equal(computeSkillOdds(12, 0), 3); // 1/36 = 2.78%
  assert.equal(computeSkillOdds(9, 2), 58); // equivalent to dc 7
});

test('evaluateSkillRoll handles success, critical, fumble, and fail-forward', () => {
  const crit = evaluateSkillRoll(6, 6, 0, 10);
  assert.equal(crit.success, true);
  assert.equal(crit.critical, true);
  assert.equal(crit.tier, 'critical');

  const fumble = evaluateSkillRoll(1, 1, 5, 5);
  assert.equal(fumble.success, false);
  assert.equal(fumble.fumble, true);
  assert.equal(fumble.tier, 'fumble');

  const ff = evaluateSkillRoll(3, 3, 1, 9);
  assert.equal(ff.success, false);
  assert.equal(ff.tier, 'failForward');
});

test('parseDialogueBlocks separates speaker dialogue and player replies from prose', () => {
  const map = { 'Мира': 'mira', 'Тео': 'theo', '{R}': 'kai' };
  const blocks = parseDialogueBlocks([
    'Поезд тронулся.',
    'Мира: — Свободно.',
    'Вы: — Спасибо!',
    'Кай: Пойдём на седьмой этаж.',
  ], 'Кай', map);
  assert.equal(blocks.length, 4);
  assert.equal(blocks[0].type, 'prose');
  assert.equal(blocks[1].type, 'dialogue');
  assert.equal(blocks[1].speaker, 'Мира');
  assert.equal(blocks[1].text, 'Свободно.');
  assert.equal(blocks[2].type, 'player');
  assert.equal(blocks[2].text, 'Спасибо!');
  assert.equal(blocks[3].speaker, 'Кай');
  assert.equal(blocks[3].avatarKey, 'kai');
});

test('deduction synthesis validates pairs symmetrically and avoids duplicates', () => {
  const list = [{ id: 'd1', title: 'Тайна', pair: ['c1', 'c2'] }];
  assert.equal(getAvailableDeductions(['c1'], [], list).length, 0);
  assert.equal(getAvailableDeductions(['c1', 'c2'], [], list).length, 1);

  const okRes = tryCombineClues('c2', 'c1', ['c1', 'c2'], [], list);
  assert.equal(okRes.ok, true);
  assert.equal(okRes.deduction.id, 'd1');

  const dupRes = tryCombineClues('c1', 'c2', ['c1', 'c2'], ['d1'], list);
  assert.equal(dupRes.ok, false);
  assert.equal(dupRes.reason, 'already');

  const missRes = tryCombineClues('c1', 'c3', ['c1', 'c3'], [], list);
  assert.equal(missRes.ok, false);
  assert.equal(missRes.reason, 'mismatch');
});

test('tactical duel triangle counters work fairly', () => {
  const parry = resolveDuelTurn({ action: 'shield', enemyIntent: 'strike', hp: 3, eh: 3, focus: 0 });
  assert.equal(parry.countered, true);
  assert.equal(parry.hp, 3);
  assert.equal(parry.focus, 1);

  const trick = resolveDuelTurn({ action: 'trick', enemyIntent: 'guard', hp: 3, eh: 3, focus: 0 });
  assert.equal(trick.countered, true);
  assert.equal(trick.eh, 2);

  const interrupt = resolveDuelTurn({ action: 'atk', enemyIntent: 'charge', hp: 3, eh: 3, focus: 1, brave: 1 });
  assert.equal(interrupt.countered, true);
  assert.equal(interrupt.eh, 1);

  assert.equal(pickEnemyIntent(0, false, 3, 3, () => 0.9), 'strike');
});

test('puzzles validate boar rotation and reverse melody steps', () => {
  assert.equal(checkBoarPuzzle(0, 0), false);
  assert.equal(checkBoarPuzzle(90, 270), true);
  assert.equal(checkBoarPuzzle(450, -90), true);

  let seq = [];
  for (let i = 0; i < SEAL_TARGET_SEQUENCE.length - 1; i++) {
    const step = checkMelodyStep(seq, SEAL_TARGET_SEQUENCE[i]);
    assert.equal(step.status, 'progress');
    seq = step.seq;
  }
  const done = checkMelodyStep(seq, SEAL_TARGET_SEQUENCE[SEAL_TARGET_SEQUENCE.length - 1]);
  assert.equal(done.status, 'solved');

  const bad = checkMelodyStep([4], 1);
  assert.equal(bad.status, 'reset');
  assert.deepEqual(bad.seq, []);
});

test('computeQuestProgress aggregates clues, deductions, and items', () => {
  const res = computeQuestProgress({ clues: ['a', 'b'], deductions: ['d1'], items: ['k'], u_medal: 1 }, 16, 6, 2);
  assert.equal(res.clues, 2);
  assert.equal(res.deductions, 1);
  assert.equal(res.endingsUnlocked, 2);
  assert.equal(res.score, 20 + 25 + 8 + 40);
});

test('getNewCharacterIntros resolves rivals and suppresses already-seen characters', () => {
  const catalog = [
    { id: 'mira', name: 'Мира Ольхова', role: 'Соседка', avatar: 'av_mira.jpg', scenes: ['comp'] },
    { id: 'theo', name: 'Тео Бриггс', role: 'Друг', avatar: 'av_theo.jpg', scenes: ['comp'] },
    { id: 'rival', name: '{R} Ренн', role: 'Тис', avatar: '__RIVAL__', scenes: ['r1'] },
  ];

  const first = getNewCharacterIntros('comp', [], catalog, 'Вайолет', 'm');
  assert.equal(first.length, 2);
  assert.equal(first[0].id, 'mira');
  assert.equal(first[1].id, 'theo');

  const partial = getNewCharacterIntros('comp', ['mira'], catalog, 'Вайолет', 'm');
  assert.equal(partial.length, 1);
  assert.equal(partial[0].id, 'theo');

  const rivalF = getNewCharacterIntros('r1', [], catalog, 'Кай', 'f');
  assert.equal(rivalF.length, 1);
  assert.equal(rivalF[0].name, 'Кай Ренн');
  assert.equal(rivalF[0].avatar, 'av_kai.jpeg');

  const rivalM = getNewCharacterIntros('r1', [], catalog, 'Вайолет', 'm');
  assert.equal(rivalM[0].avatar, 'av_violet.jpg');
});

test('resolveHotspotMedia and resolveChoiceStageCue pick expected photos and captions', () => {
  const clues = { c1: { title: 'Улика', image: 'zapiska.jpeg' } };
  assert.deepEqual(
    resolveHotspotMedia({ label: 'Пирог', stageImage: 'pirog.jpg', stageCaption: 'Яблочный пирог', clue: 'c1' }, clues),
    { file: 'pirog.jpg', caption: 'Яблочный пирог' }
  );
  assert.deepEqual(
    resolveHotspotMedia({ label: 'Записка', clue: 'c1' }, clues),
    { file: 'zapiska.jpeg', caption: 'Улика' }
  );
  assert.equal(resolveHotspotMedia({ label: 'Пусто' }, clues), null);

  const cues = { 'Распечатать конверт': { file: 'shkatulka.jpg', caption: 'Печать' } };
  assert.deepEqual(resolveChoiceStageCue('Распечатать конверт', cues), { file: 'shkatulka.jpg', caption: 'Печать' });
  assert.equal(resolveChoiceStageCue('Уйти спать', cues), null);
});

test('advanceIntroQueue pops FIFO items safely', () => {
  const q1 = advanceIntroQueue([{ id: 'a' }, { id: 'b' }]);
  assert.equal(q1.current.id, 'a');
  assert.equal(q1.rest.length, 1);

  const q2 = advanceIntroQueue(q1.rest);
  assert.equal(q2.current.id, 'b');
  assert.deepEqual(q2.rest, []);

  const q3 = advanceIntroQueue(q2.rest);
  assert.equal(q3.current, null);
  assert.deepEqual(q3.rest, []);
});

test('lesson closing lines distinguish honest success, brave improvisation, and cunning cheat', () => {
  const lines = {
    success: 'Честный успех',
    braveDone: 'Импровизация',
    cunningDone: 'Нейтральное завершение',
  };
  assert.equal(resolveLessonClosingLine('wit', lines), 'Честный успех');
  assert.equal(resolveLessonClosingLine('kind', lines), 'Честный успех');
  assert.equal(resolveLessonClosingLine('brave', lines), 'Импровизация');
  assert.equal(resolveLessonClosingLine('cunning', lines), 'Нейтральное завершение');
  assert.equal(resolveLessonClosingLine('unknown', lines), '');
});

test('lesson2 observation praise and Lumina unlock follow expected state rules', () => {
  assert.equal(shouldShowLesson2ObservationPraise('wit'), true);
  assert.equal(shouldShowLesson2ObservationPraise('cunning'), true);
  assert.equal(shouldShowLesson2ObservationPraise('brave'), false);
  assert.equal(shouldShowLesson2ObservationPraise('kind'), false);

  assert.equal(isLuminaUnlocked(null), false);
  assert.equal(isLuminaUnlocked({ cur: 'lesson2', sp: 0 }), false);
  assert.equal(isLuminaUnlocked({ cur: 'lesson2', sp: 1 }), true);
  assert.equal(isLuminaUnlocked({ cur: 'lib0', sp: 1 }), true);
  assert.equal(isLuminaUnlocked({ cur: 'library', sp: 0 }), true);
  assert.equal(isLuminaUnlocked({ cur: 'fl7', sp: 0 }), true);
  assert.equal(isLuminaUnlocked({ cur: 'c2a', sp: 0 }), true);
});
