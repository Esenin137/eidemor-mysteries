// Pure, DOM-free game mechanics for "Тайна картины" (2026 interactive text-quest upgrade).
// Tested directly with node:test in game/engine.test.js.

export const DICE_DISTRIBUTION_2D6 = (() => {
  const counts = {};
  for (let a = 1; a <= 6; a++) {
    for (let b = 1; b <= 6; b++) {
      counts[a + b] = (counts[a + b] || 0) + 1;
    }
  }
  return counts;
})();

/**
 * Exact probability (0..100 integer) of rolling d1 + d2 + bonus >= dc.
 */
export function computeSkillOdds(dc, bonus = 0) {
  let wins = 0;
  for (let sum = 2; sum <= 12; sum++) {
    if (sum + bonus >= dc) {
      wins += DICE_DISTRIBUTION_2D6[sum];
    }
  }
  return Math.round((wins / 36) * 100);
}

/**
 * Evaluates a 2d6 skill check with critical success (double 6 or sum+bonus >= dc+4)
 * and fail-forward metadata.
 */
export function evaluateSkillRoll(d1, d2, bonus = 0, dc = 9) {
  const natural = d1 + d2;
  const total = natural + bonus;
  const critical = (d1 === 6 && d2 === 6) || (total >= dc + 4 && natural !== 2);
  const fumble = d1 === 1 && d2 === 1;
  const success = !fumble && (critical || total >= dc);
  return {
    d1,
    d2,
    natural,
    bonus,
    total,
    dc,
    success,
    critical,
    fumble,
    tier: critical ? 'critical' : success ? 'success' : fumble ? 'fumble' : 'failForward',
  };
}

/**
 * Parses Russian story paragraphs into either structured dialogue blocks (with speaker)
 * or narrative prose blocks. Preserves order and supports multi-speaker lines.
 */
export function parseDialogueBlocks(paragraphs, rivalName = 'Кай', speakerMap = {}) {
  const blocks = [];
  const knownSpeakers = Object.keys(speakerMap).sort((a, b) => b.length - a.length);

  for (const raw of paragraphs) {
    if (!raw || !raw.trim()) continue;
    const text = raw.trim();

    let matched = null;
    for (const sp of knownSpeakers) {
      const normalized = sp === '{R}' ? rivalName : sp;
      if (text.startsWith(normalized + ':')) {
        matched = {
          type: 'dialogue',
          speaker: normalized,
          avatarKey: speakerMap[sp],
          text: text.slice(normalized.length + 1).replace(/^\s*[—–-]\s*/, '').trim(),
        };
        break;
      }
    }

    if (text.startsWith('Вы:')) {
      blocks.push({
        type: 'player',
        speaker: 'Вы',
        text: text.slice(3).replace(/^\s*[—–-]\s*/, '').trim(),
      });
      continue;
    }

    if (matched) {
      blocks.push(matched);
    } else {
      blocks.push({
        type: 'prose',
        text,
      });
    }
  }
  return blocks;
}

/**
 * Returns deduction recipes that can currently be synthesized from collected clues.
 */
export function getAvailableDeductions(clueIds, foundDeductions, deductionsList) {
  const clueSet = new Set(clueIds || []);
  const doneSet = new Set(foundDeductions || []);
  return (deductionsList || []).filter(
    (d) => !doneSet.has(d.id) && clueSet.has(d.pair[0]) && clueSet.has(d.pair[1])
  );
}

/**
 * Attempts to combine two clue IDs into a deduction.
 */
export function tryCombineClues(clueA, clueB, clueIds, foundDeductions, deductionsList) {
  if (!clueA || !clueB || clueA === clueB) {
    return { ok: false, reason: 'same', message: 'Выберите две разные улики.' };
  }
  const clueSet = new Set(clueIds || []);
  if (!clueSet.has(clueA) || !clueSet.has(clueB)) {
    return { ok: false, reason: 'missing', message: 'Одна из улик ещё не найдена.' };
  }
  const match = (deductionsList || []).find(
    (d) =>
      (d.pair[0] === clueA && d.pair[1] === clueB) ||
      (d.pair[0] === clueB && d.pair[1] === clueA)
  );
  if (!match) {
    return { ok: false, reason: 'mismatch', message: 'Эти улики пока не складываются в единый вывод.' };
  }
  if ((foundDeductions || []).includes(match.id)) {
    return { ok: false, reason: 'already', message: 'Этот вывод уже записан в дневнике.' };
  }
  return {
    ok: true,
    deduction: match,
    message: `Озарение: «${match.title}»`,
  };
}

/**
 * Enemy telegraphed intents for the tactical spell duel.
 * Triangle:
 *  - 'strike' (Толчок) beats 'charge' (Концентрация)
 *  - 'shield' (Щит) beats 'strike' (Атака / Удар по ногам)
 *  - 'trick' (Уловка) beats 'guard' (Стойка / Защита)
 */
export const DUEL_INTENTS = {
  strike: { id: 'strike', label: 'Толчок', bossLabel: 'Ледяная волна', hint: 'Удар — лучше встретить Щитом' },
  guard: { id: 'guard', label: 'Глухой щит', bossLabel: 'Стена инея', hint: 'Защита — пробивается Уловкой' },
  charge: { id: 'charge', label: 'Концентрация', bossLabel: 'Сбор осколков', hint: 'Подготовка — сбивается Толчком' },
};

export function pickEnemyIntent(turn, isBoss, hp, enemyHp, rng = Math.random) {
  if (turn === 0) return 'strike';
  const r = rng();
  if (enemyHp === 1 && !isBoss) {
    return r < 0.55 ? 'guard' : 'strike';
  }
  if (isBoss) {
    if (turn % 3 === 1) return 'charge';
    return r < 0.45 ? 'strike' : r < 0.78 ? 'guard' : 'charge';
  }
  if (r < 0.45) return 'strike';
  if (r < 0.75) return 'guard';
  return 'charge';
}

/**
 * Resolves one tactical turn of the spellcasting duel.
 * Returns updated values + narrative feedback + FX cues (hitstop, shake, clash).
 */
export function resolveDuelTurn({
  action,
  enemyIntent,
  hp,
  eh,
  focus = 0,
  brave = 0,
  wit = 0,
  cunning = 0,
  hasGlove = false,
  isBoss = false,
  rivalName = 'Кай',
}) {
  let nextHp = hp;
  let nextEh = eh;
  let nextFocus = focus;
  let text = '';
  let fx = 'neutral';
  let countered = false;
  let consumed = null;

  const powerBonus = focus > 0 ? 1 : 0;

  if (action === 'cone') {
    nextEh -= 1;
    nextFocus = Math.min(2, nextFocus + 1);
    text = 'Вы бросаете лиловую шишку — она хлопает искрами, и ваш толчок попадает точно в цель!';
    fx = 'hit-enemy';
    countered = true;
    consumed = 'cone';
  } else if (action === 'mh') {
    nextEh -= 1;
    text = 'Мира кричит из толпы: «Локоть, смотри на правый локоть!» — ваш луч ложится безупречно.';
    fx = 'hit-enemy';
    countered = true;
    consumed = 'mh';
  } else if (action === 'th') {
    nextEh -= 1;
    text = 'Крошка, белая мышь Тео, прыгает на край мантии соперника — тот отступает, и вы бьёте без помех!';
    fx = 'hit-enemy';
    countered = true;
    consumed = 'th';
  } else if (action === 'help') {
    nextEh -= 1;
    text = `${rivalName} выпускает вспомогательные чары из-за вашей спины — попадание!`;
    fx = 'hit-enemy';
    countered = true;
    consumed = 'hl';
  } else if (action === 'focus') {
    nextFocus = Math.min(2, nextFocus + 1);
    if (enemyIntent === 'strike') {
      nextHp -= 1;
      text = 'Вы копите силу, но встречный толчок сбивает вас с ног!';
      fx = 'hit-player';
    } else {
      text = 'Вы выравниваете дыхание и собираете концентрацию (+1 к следующему удару).';
      fx = 'focus';
    }
  } else if (action === 'atk') {
    if (enemyIntent === 'charge') {
      const dmg = Math.min(nextEh, 1 + (powerBonus && brave >= 1 ? 1 : 0));
      nextEh -= dmg;
      nextFocus = 0;
      countered = true;
      text = dmg > 1
        ? 'Контрудар! Вы сбиваете концентрацию усиленным заклинанием (−2 силы соперника)!'
        : 'Вы опережаете соперника и сбиваете его концентрацию точным толчком!';
      fx = 'crit-enemy';
    } else if (enemyIntent === 'guard') {
      if (hasGlove || powerBonus) {
        nextEh -= 1;
        nextFocus = 0;
        text = 'Сильный импульс пробивает край щита — задето!';
        fx = 'hit-enemy';
      } else {
        text = 'Заклинание звенит о выставленный щит и рассыпается искрами.';
        fx = 'clash';
      }
    } else {
      // Both strike -> clash, brave/glove tips the edge
      if (hasGlove || powerBonus || brave >= 2) {
        nextEh -= 1;
        nextFocus = 0;
        text = 'Два луча сшибаются над залом — ваш толчок оказывается твёрже!';
        fx = 'hit-enemy';
      } else {
        nextHp -= 1;
        text = 'Встречный удар оказывается быстрее и отбрасывает вас к линии круга.';
        fx = 'hit-player';
      }
    }
  } else if (action === 'shield') {
    if (enemyIntent === 'strike') {
      nextFocus = Math.min(2, nextFocus + 1);
      countered = true;
      text = 'Щит встаёт точно вовремя! Чужой луч скользит в сторону, и вы перехватываете инициативу (+1 концентрация).';
      fx = 'parry';
    } else if (enemyIntent === 'charge') {
      text = 'Вы держите щит, а соперник тем временем сгущает опасный заряд.';
      fx = 'neutral';
    } else {
      text = 'Оба выжидаете за щитами — зал затихает на секунду.';
      fx = 'clash';
    }
  } else if (action === 'trick') {
    if (enemyIntent === 'guard') {
      nextEh -= 1;
      nextFocus = 0;
      countered = true;
      text = 'Ложный выпад! Соперник поднимает щит не туда, и ваш удар проходит чисто.';
      fx = 'crit-enemy';
    } else if (enemyIntent === 'charge') {
      if (cunning >= 1 || powerBonus) {
        nextEh -= 1;
        nextFocus = 0;
        text = 'Пока соперник смотрит на вашу тень, вы сбиваете его заряд!';
        fx = 'hit-enemy';
      } else {
        text = 'Уловка едва задевает край мантии, не сбив заклинание.';
        fx = 'neutral';
      }
    } else {
      if (wit >= 2) {
        text = 'Вы успеваете уйти с линии удара, но времени на ответ не хватает.';
        fx = 'clash';
      } else {
        nextHp -= 1;
        text = 'Прямой удар оказывается быстрее ложного выпада и достаёт вас!';
        fx = 'hit-player';
      }
    }
  }

  return {
    hp: Math.max(0, nextHp),
    eh: Math.max(0, nextEh),
    focus: nextFocus,
    text,
    fx,
    countered,
    consumed,
  };
}

/**
 * Stone boar gate puzzle (scene `gate`). Both boars must face inward toward the lock
 * (left = 90 deg right/inward, right = 270 deg left/inward).
 */
export function checkBoarPuzzle(leftDeg, rightDeg) {
  const norm = (d) => ((d % 360) + 360) % 360;
  return norm(leftDeg) === 90 && norm(rightDeg) === 270;
}

/**
 * Frame sealing reverse melody puzzle (scene `e_seal`).
 * Original crest order: [1, 3, 2, 4] -> Reversed sealing order: [4, 2, 3, 1].
 */
export const SEAL_TARGET_SEQUENCE = [4, 2, 3, 1];

export function checkMelodyStep(currentSeq, noteId) {
  const next = [...currentSeq, noteId];
  const idx = next.length - 1;
  if (SEAL_TARGET_SEQUENCE[idx] !== noteId) {
    return { status: 'reset', seq: [], message: 'Струна дребезжит фальшиво. Попробуйте с начала.' };
  }
  if (next.length === SEAL_TARGET_SEQUENCE.length) {
    return { status: 'solved', seq: next, message: 'Печать на раме отзывается ровным золотым звоном!' };
  }
  return { status: 'progress', seq: next, message: `Верно (${next.length}/${SEAL_TARGET_SEQUENCE.length}).` };
}

/**
 * Computes quest completion telemetry for UI badges and endings.
 */
export function computeQuestProgress(state, totalClues = 16, totalDeductions = 6, endingsUnlocked = 0) {
  const clues = (state?.clues || []).length;
  const deductions = (state?.deductions || []).length;
  const items = (state?.items || []).length;
  const score = clues * 10 + deductions * 25 + items * 8 + (state?.u_medal ? 40 : 0) + (state?.inv?.compass ? 30 : 0);
  return {
    clues,
    totalClues,
    deductions,
    totalDeductions,
    items,
    endingsUnlocked,
    score,
  };
}

/**
 * Returns newly encountered characters for a given scene, resolving rival name/avatar
 * without repeating already-seen characters.
 */
export function getNewCharacterIntros(sceneId, seenCharIds = [], introsCatalog = [], rivalName = 'Кай', gender = 'm') {
  const seen = new Set(seenCharIds || []);
  const results = [];
  for (const entry of introsCatalog || []) {
    if (!entry || seen.has(entry.id)) continue;
    if (!Array.isArray(entry.scenes) || !entry.scenes.includes(sceneId)) continue;
    results.push({
      id: entry.id,
      name: String(entry.name || '').replace(/\{R\}/g, rivalName),
      role: String(entry.role || '').replace(/\{R\}/g, rivalName),
      avatar: entry.avatar === '__RIVAL__'
        ? (gender === 'f' ? 'av_kai.jpeg' : 'av_violet.jpg')
        : entry.avatar,
    });
  }
  return results;
}

/**
 * Resolves the stage close-up image for an inspected hotspot pin,
 * preferring explicit stageImage and falling back to linked clue artwork.
 */
export function resolveHotspotMedia(pin, clueCatalog = {}) {
  if (!pin) return null;
  if (pin.stageImage) {
    return {
      file: pin.stageImage,
      caption: pin.stageCaption || pin.label || '',
    };
  }
  if (pin.clue && clueCatalog?.[pin.clue]?.image) {
    return {
      file: clueCatalog[pin.clue].image,
      caption: clueCatalog[pin.clue].title || pin.label || '',
    };
  }
  return null;
}

/**
 * Matches a choice button label against action-triggered stage photo cues.
 */
export function resolveChoiceStageCue(choiceLabel, cueMap = {}) {
  const label = String(choiceLabel || '').trim();
  if (!label) return null;
  for (const [prefix, cue] of Object.entries(cueMap || {})) {
    if (label.startsWith(prefix) && cue?.file) {
      return { file: cue.file, caption: cue.caption || '' };
    }
  }
  return null;
}

/**
 * Advances a FIFO character introduction queue.
 */
export function advanceIntroQueue(queue = []) {
  if (!Array.isArray(queue) || queue.length === 0) {
    return { current: null, rest: [] };
  }
  return { current: queue[0], rest: queue.slice(1) };
}

/**
 * Selects the professor's closing line for the transfiguration lesson based on the chosen outcome.
 * Honest transformations (wit/kind) receive the approved praise; brave/cunning receive distinct reactions.
 */
export function resolveLessonClosingLine(outcome, lessonLines = {}) {
  if (outcome === 'brave') return lessonLines.braveDone || '';
  if (outcome === 'cunning') return lessonLines.cunningDone || '';
  if (outcome === 'wit' || outcome === 'kind') return lessonLines.success || '';
  return '';
}

/**
 * Returns true only when the lesson2 outcome specifically demonstrates keen observation/attention.
 */
export function shouldShowLesson2ObservationPraise(outcome) {
  return outcome === 'wit' || outcome === 'cunning';
}

/**
 * Determines whether the Lumina lantern utility should be unlocked for the current state.
 * Remains locked in lesson2 until the wand practice actually succeeds (S.sp === 1).
 */
export function isLuminaUnlocked(state) {
  if (!state) return false;
  return !!(
    state.sp ||
    state.cur === 'library' ||
    state.cur === 'fl7' ||
    state.cur === 'portrait' ||
    state.cur?.startsWith('c2') ||
    state.cur === 'sr0'
  );
}
