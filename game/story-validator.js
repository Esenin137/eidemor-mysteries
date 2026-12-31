/**
 * Статический валидатор сюжетного графа первой части игры «Загадки Эйдемора».
 *
 * Работает напрямую с данными из `createStoryContext()` (game/story-data.js),
 * не дублирует сюжет, не запускает игровые коллбэки (`c[6]`, `scene.on`, `sh`),
 * не обращается к `localStorage`, DOM или сохранениям.
 */

import { pathToFileURL } from 'node:url';
import { createStoryContext } from './story-data.js';

export const DEFAULT_START_ID = 'pr0';

export const DEFAULT_REQUIRED_ENDINGS = ['v4a', 'v4b', 'v4c', 'v4d', 'v4m', 'v4t'];

/**
 * Переходы, выполняемые движком/интерфейсом в `game/app.js` вне массивов `G[id].c`.
 * Не смешиваются с обычными переходами `G`, а помечаются отдельным типом.
 */
export const DEFAULT_ENGINE_TRANSITIONS = [
  {
    from: 'e_deal',
    to: 'r1',
    type: 'engine',
    label: 'Глава вторая: новая встреча (e === 1)',
    source: 'game/app.js:1322-1323',
    note: 'Кнопка продолжения после финала первой главы (scene.e === 1).',
  },
  {
    from: 'e_friends',
    to: 'r1',
    type: 'engine',
    label: 'Глава вторая: новая встреча (e === 1)',
    source: 'game/app.js:1322-1323',
    note: 'Кнопка продолжения после финала первой главы (scene.e === 1).',
  },
  {
    from: 'e_seal',
    to: 'r1',
    type: 'engine',
    label: 'Глава вторая: новая встреча (e === 1)',
    source: 'game/app.js:1322-1323',
    note: 'Кнопка продолжения после финала первой главы (scene.e === 1).',
  },
  {
    from: 'e_duel',
    to: 'r1',
    type: 'engine',
    label: 'Глава вторая: новая встреча (e === 1)',
    source: 'game/app.js:1322-1323',
    note: 'Кнопка продолжения после финала первой главы (scene.e === 1).',
  },
  {
    from: 'fin',
    to: 'c3a',
    type: 'engine',
    label: 'Глава четвёртая: рассвет (e === 2)',
    source: 'game/app.js:1325-1326',
    note: 'Кнопка продолжения после конца третьей главы (scene.e === 2).',
  },
  {
    from: 'fin2',
    to: 'v1',
    type: 'engine',
    label: 'Глава пятая: возвращение (e === 4)',
    source: 'game/app.js:1328-1329',
    note: 'Кнопка продолжения после конца четвёртой главы (scene.e === 4).',
  },
  {
    from: 'duel',
    to: 'v4b',
    type: 'engine-conditional',
    condition: 'S.eh <= 0 && S.boss',
    label: 'Победа в финальной дуэли (UI-обработчик дуэли)',
    source: 'game/app.js:1121-1123',
    note: 'Прямой вызов showScene("v4b") в executeDuelAction при победе над {R}.',
  },
  {
    from: 'duel',
    to: 'dw',
    type: 'engine-conditional',
    condition: 'S.eh <= 0 && !S.boss',
    label: 'Победа в обычной дуэли (UI-обработчик дуэли)',
    source: 'game/app.js:1121-1123',
    note: 'Прямой вызов showScene("dw") в executeDuelAction при победе над Мареком.',
  },
  {
    from: 'duel',
    to: 'v4d',
    type: 'engine-conditional',
    condition: 'S.hp <= 0 && S.boss',
    label: 'Поражение в финальной дуэли (UI-обработчик дуэли)',
    source: 'game/app.js:1127-1129',
    note: 'Прямой вызов showScene("v4d") в executeDuelAction при поражении от {R}.',
  },
  {
    from: 'duel',
    to: 'dl',
    type: 'engine-conditional',
    condition: 'S.hp <= 0 && !S.boss',
    label: 'Поражение в обычной дуэли (UI-обработчик дуэли)',
    source: 'game/app.js:1127-1129',
    note: 'Прямой вызов showScene("dl") в executeDuelAction при поражении от Марека.',
  },
  // Кнопки переигрывания глав (исключаются из прямой достижимости сюжета).
  {
    from: 'e_deal',
    to: 'pr0',
    type: 'replay',
    label: 'Переиграть главу сначала (redo)',
    source: 'game/app.js:1324',
  },
  {
    from: 'e_friends',
    to: 'pr0',
    type: 'replay',
    label: 'Переиграть главу сначала (redo)',
    source: 'game/app.js:1324',
  },
  {
    from: 'e_seal',
    to: 'pr0',
    type: 'replay',
    label: 'Переиграть главу сначала (redo)',
    source: 'game/app.js:1324',
  },
  {
    from: 'e_duel',
    to: 'pr0',
    type: 'replay',
    label: 'Переиграть главу сначала (redo)',
    source: 'game/app.js:1324',
  },
  {
    from: 'fin',
    to: 'c2a',
    type: 'replay',
    label: 'Переиграть ледяной ход (redo)',
    source: 'game/app.js:1327',
  },
  {
    from: 'fin2',
    to: 'c3a',
    type: 'replay',
    label: 'Переиграть рассвет (redo)',
    source: 'game/app.js:1330',
  },
];

/**
 * Пояснения по игровому состоянию для финалов (только информационный слой,
 * отдельно от графовой достижимости).
 */
export const DEFAULT_ENDING_STATE_NOTES = {
  v4a: 'Требует выбора в v3: либо S.love >= 3, либо наличие кулона (pend) при S.love >= 2.',
  v4b: 'Требует боя b0 -> duel (S.boss = 1) и победы (S.eh <= 0) в дуэли.',
  v4c: 'Требует выбора в v3 при наличии предмета compass (получается в srw).',
  v4d: 'Требует боя b0 -> duel (S.boss = 1) и поражения (S.hp <= 0) в дуэли.',
  v4m: 'Требует выбора в v3 при условии mi (высокая дружба с Мирой, 2+).',
  v4t: 'Требует выбора в v3 при условии te (высокая дружба с Тео, 2+).',
};

const VALID_SCENE_ID_PATTERN = /^[A-Za-z0-9_]+$/;
const ACTIVE_PROGRESS_TYPES = new Set([
  'choice',
  'choice-conditional',
  'dynamic',
  'dynamic-conditional',
  'engine',
  'engine-conditional',
]);
const UNCONDITIONAL_TYPES = new Set(['choice', 'engine']);

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Находит парную закрывающую скобку, пропуская строковые литералы.
 */
function findMatchingDelimiter(src, startIdx, openChar, closeChar) {
  let depth = 0;
  let quote = null;
  for (let i = startIdx; i < src.length; i++) {
    const ch = src[i];
    if (quote) {
      if (ch === '\\') {
        i++;
        continue;
      }
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') {
      quote = ch;
      continue;
    }
    if (ch === openChar) depth++;
    else if (ch === closeChar) {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

/**
 * Делит содержимое массива/аргументов на элементы верхнего уровня.
 */
function splitTopLevelCommas(src) {
  const parts = [];
  let start = 0;
  let paren = 0;
  let bracket = 0;
  let brace = 0;
  let quote = null;

  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quote) {
      if (ch === '\\') {
        i++;
        continue;
      }
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') {
      quote = ch;
      continue;
    }
    if (ch === '(') paren++;
    else if (ch === ')') paren--;
    else if (ch === '[') bracket++;
    else if (ch === ']') bracket--;
    else if (ch === '{') brace++;
    else if (ch === '}') brace--;
    else if (ch === ',' && paren === 0 && bracket === 0 && brace === 0) {
      parts.push(src.slice(start, i).trim());
      start = i + 1;
    }
  }
  const tail = src.slice(start).trim();
  if (tail.length > 0) parts.push(tail);
  return parts;
}

function unquoteLiteral(expr) {
  const trimmed = expr.trim();
  if (
    trimmed.length >= 2 &&
    ((trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'")))
  ) {
    return trimmed.slice(1, -1);
  }
  return null;
}

/**
 * Безопасно извлекает все строковые литералы целей из return-выражения функции,
 * например: `return S.eh<=0?(S.boss?"v4b":"dw"):S.hp<=0?(S.boss?"v4d":"dl"):"duel"`.
 * Не выполняет функцию и не использует eval.
 */
export function extractReturnBranchTargets(fnSrc) {
  const src = String(fnSrc || '').trim();
  const returnMatches = [...src.matchAll(/\breturn\s+([^;{}]+)(?:;|(?=\}))/g)];
  const targets = [];
  const seen = new Set();

  const collectExpr = (expr, conditionHint = '') => {
    const cleaned = expr.trim();
    if (!cleaned) return;
    const unwrapped =
      cleaned.startsWith('(') &&
      findMatchingDelimiter(cleaned, 0, '(', ')') === cleaned.length - 1
        ? cleaned.slice(1, -1).trim()
        : cleaned;

    const lit = unquoteLiteral(unwrapped);
    if (lit !== null) {
      if (!seen.has(`${lit}::${conditionHint}`)) {
        seen.add(`${lit}::${conditionHint}`);
        targets.push({ target: lit, condition: conditionHint });
      }
      return;
    }

    // Разбираем тернарный оператор верхнего уровня: cond ? a : b
    let paren = 0;
    let bracket = 0;
    let brace = 0;
    let quote = null;
    let qPos = -1;
    let cPos = -1;
    let ternaryDepth = 0;

    for (let i = 0; i < unwrapped.length; i++) {
      const ch = unwrapped[i];
      if (quote) {
        if (ch === '\\') {
          i++;
          continue;
        }
        if (ch === quote) quote = null;
        continue;
      }
      if (ch === '"' || ch === "'" || ch === '`') {
        quote = ch;
        continue;
      }
      if (ch === '(') paren++;
      else if (ch === ')') paren--;
      else if (ch === '[') bracket++;
      else if (ch === ']') bracket--;
      else if (ch === '{') brace++;
      else if (ch === '}') brace--;
      else if (paren === 0 && bracket === 0 && brace === 0) {
        if (ch === '?' && qPos === -1) {
          qPos = i;
        } else if (ch === '?' && qPos !== -1) {
          ternaryDepth++;
        } else if (ch === ':' && qPos !== -1) {
          if (ternaryDepth === 0) {
            cPos = i;
            break;
          }
          ternaryDepth--;
        }
      }
    }

    if (qPos !== -1 && cPos !== -1) {
      const cond = unwrapped.slice(0, qPos).trim();
      const yesBranch = unwrapped.slice(qPos + 1, cPos).trim();
      const noBranch = unwrapped.slice(cPos + 1).trim();
      const yesCond = conditionHint ? `${conditionHint} && (${cond})` : cond;
      const noCond = conditionHint ? `${conditionHint} && !(${cond})` : `!(${cond})`;
      collectExpr(yesBranch, yesCond);
      collectExpr(noBranch, noCond);
    }
  };

  // Поддержка стрелочной функции без return: () => cond ? "a" : "b"
  if (returnMatches.length === 0) {
    const arrowIdx = src.indexOf('=>');
    if (arrowIdx !== -1) {
      const body = src.slice(arrowIdx + 2).trim();
      if (!body.startsWith('{')) {
        collectExpr(body, '');
      }
    }
  } else {
    for (const m of returnMatches) {
      collectExpr(m[1], '');
    }
  }

  return targets;
}

/**
 * Извлекает локальные строковые/функциональные переменные вида `var f = function(){...}`
 * или `const next = "scene"`.
 */
function extractLocalTargetVars(src) {
  const vars = new Map();
  const varRe = /\b(?:var|let|const)\s+([A-Za-z_$][A-Za-z0-9_$]*)\s*=\s*/g;
  let match;
  while ((match = varRe.exec(src)) !== null) {
    const name = match[1];
    const valueStart = match.index + match[0].length;
    const rest = src.slice(valueStart);

    if (rest.startsWith('function')) {
      const braceStart = rest.indexOf('{');
      if (braceStart !== -1) {
        const braceEnd = findMatchingDelimiter(rest, braceStart, '{', '}');
        if (braceEnd !== -1) {
          const fnBody = rest.slice(0, braceEnd + 1);
          const branches = extractReturnBranchTargets(fnBody);
          if (branches.length > 0) {
            vars.set(name, { kind: 'fn', branches, source: fnBody });
          }
        }
      }
    } else if (/^(?:\([^)]*\)|[A-Za-z_$][A-Za-z0-9_$]*)\s*=>/.test(rest)) {
      const arrowIdx = rest.indexOf('=>');
      const afterArrow = rest.slice(arrowIdx + 2).trimStart();
      if (afterArrow.startsWith('{')) {
        const braceStart = rest.indexOf('{', arrowIdx + 2);
        const braceEnd = findMatchingDelimiter(rest, braceStart, '{', '}');
        if (braceEnd !== -1) {
          const fnBody = rest.slice(0, braceEnd + 1);
          const branches = extractReturnBranchTargets(fnBody);
          if (branches.length > 0) {
            vars.set(name, { kind: 'fn', branches, source: fnBody });
          }
        }
      } else {
        const semi = rest.indexOf(';', arrowIdx + 2);
        const fnBody = (semi === -1 ? rest : rest.slice(0, semi)).trim();
        const branches = extractReturnBranchTargets(fnBody);
        if (branches.length > 0) {
          vars.set(name, { kind: 'fn', branches, source: fnBody });
        }
      }
    } else {
      const semi = rest.indexOf(';');
      const expr = (semi === -1 ? rest : rest.slice(0, semi)).trim();
      const lit = unquoteLiteral(expr);
      if (lit !== null) {
        vars.set(name, { kind: 'literal', value: lit });
      }
    }
  }
  return vars;
}

/**
 * Извлекает массив выборов из динамической функции `scene.c()` без её исполнения.
 * Поддерживает `return [ [...], [...] ]`, условные ветки `.map(function(){ return [...] })`
 * и тернарный выбор между массивами.
 */
function extractChoiceTuplesFromSource(fnSrc) {
  const tuples = [];

  const scanArrayAt = (src, openBracketIdx, meta = {}) => {
    const closeIdx = findMatchingDelimiter(src, openBracketIdx, '[', ']');
    if (closeIdx === -1) return;
    const inner = src.slice(openBracketIdx + 1, closeIdx);
    const items = splitTopLevelCommas(inner);
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (!item.startsWith('[')) continue;
      const itemClose = findMatchingDelimiter(item, 0, '[', ']');
      if (itemClose !== item.length - 1) continue;
      const elems = splitTopLevelCommas(item.slice(1, itemClose));
      if (elems.length >= 2) {
        tuples.push({
          elems,
          index: i,
          fromBranch: meta.fromBranch || '',
          raw: item,
        });
      }
    }
  };

  // Ищем все `return [` и `return [ ... ]` после `.map(function(...){ return [...] })`
  const returnArrayRe = /\breturn\s*(?:[^;]*?\?\s*)?\[/g;
  let m;
  while ((m = returnArrayRe.exec(fnSrc)) !== null) {
    const openIdx = fnSrc.indexOf('[', m.index);
    if (openIdx === -1) continue;
    // Пропускаем вложенный массив-кортеж, который будет просканирован через родительский `return [ [..] ]`
    const closeIdx = findMatchingDelimiter(fnSrc, openIdx, '[', ']');
    if (closeIdx === -1) continue;
    const inner = fnSrc.slice(openIdx + 1, closeIdx).trim();

    if (inner.startsWith('[')) {
      scanArrayAt(fnSrc, openIdx, { fromBranch: 'return-array' });
    } else if (m[0].includes('return')) {
      // Например `.map(function(k){ return [TB[k], "hall", k, "", "..."] })`
      const elems = splitTopLevelCommas(inner);
      if (elems.length >= 2) {
        tuples.push({
          elems,
          index: tuples.length,
          fromBranch: 'map-tuple',
          raw: fnSrc.slice(openIdx, closeIdx + 1),
        });
      }
    }
  }

  // Обработка тернарных веток внутри `return cond ? A.map(...) : [[...]]`
  const altArrayRe = /:\s*\[\s*\[/g;
  while ((m = altArrayRe.exec(fnSrc)) !== null) {
    const openIdx = fnSrc.indexOf('[', m.index);
    if (openIdx !== -1) {
      scanArrayAt(fnSrc, openIdx, { fromBranch: 'ternary-alt' });
    }
  }

  return tuples;
}

/**
 * Статический разбор динамической функции `scene.c` без выполнения коллбэков.
 */
export function extractDynamicChoiceTransitions(sceneId, fn) {
  const fnSrc = Function.prototype.toString.call(fn);
  const localVars = extractLocalTargetVars(fnSrc);
  const rawTuples = extractChoiceTuplesFromSource(fnSrc);
  const transitions = [];
  const manualNotes = [];
  const dedup = new Set();

  const pushUnique = (entry) => {
    const key = [
      entry.from,
      entry.to,
      entry.type,
      entry.condition,
      entry.label,
      entry.status,
    ].join('||');
    if (dedup.has(key)) return;
    dedup.add(key);
    transitions.push(entry);
  };

  if (rawTuples.length === 0) {
    const branches = extractReturnBranchTargets(fnSrc);
    if (branches.length > 0) {
      for (const br of branches) {
        pushUnique({
          from: sceneId,
          to: br.target,
          type: br.condition ? 'dynamic-conditional' : 'dynamic',
          choiceIndex: null,
          label: '(динамическая функция c)',
          condition: br.condition,
          status: 'ok',
          source: `G.${sceneId}.c`,
          note: 'Цель извлечена статически из return-выражения функции c без её выполнения.',
        });
      }
      manualNotes.push({
        sceneId,
        kind: 'dynamic-c',
        detail: `Функция c() в сцене "${sceneId}" возвращает переходы динамически; извлечено веток: ${branches.length}.`,
      });
    } else {
      pushUnique({
        from: sceneId,
        to: null,
        type: 'dynamic',
        choiceIndex: null,
        label: '(неразобранная динамическая функция c)',
        condition: '',
        status: 'indeterminate',
        source: `G.${sceneId}.c`,
        note: 'Статический анализ не смог надёжно извлечь целевые сцены из тела функции c().',
      });
      manualNotes.push({
        sceneId,
        kind: 'indeterminate-c',
        detail: `Не удалось статически разобрать переходы функции c() в сцене "${sceneId}". Требуется ручная проверка.`,
      });
    }
    return { transitions, manualNotes };
  }

  for (const tuple of rawTuples) {
    const labelRaw = tuple.elems[0];
    const targetRaw = tuple.elems[1];
    const condRaw = tuple.elems.length >= 6 ? unquoteLiteral(tuple.elems[5]) || '' : '';
    const label = unquoteLiteral(labelRaw) || labelRaw;
    const isMapBranch = tuple.fromBranch === 'map-tuple';

    const litTarget = unquoteLiteral(targetRaw);
    if (litTarget !== null) {
      const isConditional = Boolean(condRaw) || isMapBranch || tuple.fromBranch === 'ternary-alt';
      pushUnique({
        from: sceneId,
        to: litTarget,
        type: isConditional ? 'dynamic-conditional' : 'dynamic',
        choiceIndex: tuple.index,
        label,
        condition: condRaw || (isMapBranch ? 'dynamic-branch (map)' : tuple.fromBranch === 'ternary-alt' ? 'dynamic-branch (else)' : ''),
        status: 'ok',
        source: `G.${sceneId}.c[${tuple.index}]`,
        note: 'Извлечено статически из динамической функции c() без исполнения коллбэков.',
      });
      continue;
    }

    if (localVars.has(targetRaw)) {
      const info = localVars.get(targetRaw);
      if (info.kind === 'literal') {
        pushUnique({
          from: sceneId,
          to: info.value,
          type: condRaw ? 'dynamic-conditional' : 'dynamic',
          choiceIndex: tuple.index,
          label,
          condition: condRaw,
          status: 'ok',
          source: `G.${sceneId}.c[${tuple.index}]`,
          note: `Цель через локальную переменную "${targetRaw}".`,
        });
      } else {
        for (const br of info.branches) {
          const combinedCond = [condRaw, br.condition].filter(Boolean).join(' && ');
          pushUnique({
            from: sceneId,
            to: br.target,
            type: 'dynamic-conditional',
            choiceIndex: tuple.index,
            label,
            condition: combinedCond,
            status: 'ok',
            source: `G.${sceneId}.c[${tuple.index}] -> ${targetRaw}()`,
            note: `Цель извлечена из локальной функции "${targetRaw}" без её выполнения.`,
          });
        }
      }
      continue;
    }

    if (targetRaw.startsWith('function') || targetRaw.includes('=>')) {
      const branches = extractReturnBranchTargets(targetRaw);
      if (branches.length > 0) {
        for (const br of branches) {
          const combinedCond = [condRaw, br.condition].filter(Boolean).join(' && ');
          pushUnique({
            from: sceneId,
            to: br.target,
            type: 'dynamic-conditional',
            choiceIndex: tuple.index,
            label,
            condition: combinedCond,
            status: 'ok',
            source: `G.${sceneId}.c[${tuple.index}][1]`,
            note: 'Цель извлечена из встроенной функции выбора c[1] без её выполнения.',
          });
        }
      } else {
        pushUnique({
          from: sceneId,
          to: null,
          type: 'dynamic',
          choiceIndex: tuple.index,
          label,
          condition: condRaw,
          status: 'indeterminate',
          source: `G.${sceneId}.c[${tuple.index}][1]`,
          note: 'Встроенная функция цели c[1] не содержит статически определимых строковых целей.',
        });
      }
      continue;
    }

    pushUnique({
      from: sceneId,
      to: null,
      type: 'dynamic',
      choiceIndex: tuple.index,
      label,
      condition: condRaw,
      status: 'indeterminate',
      source: `G.${sceneId}.c[${tuple.index}][1]`,
      note: `Динамическое выражение цели (${targetRaw}) нельзя надёжно свести к статическому ID сцены.`,
    });
  }

  manualNotes.push({
    sceneId,
    kind: 'dynamic-c',
    detail: `Сцена "${sceneId}" формирует варианты выбора динамически через функцию c(); извлечено переходов: ${transitions.length}. Условия зависят от состояния игры.`,
  });

  return { transitions, manualNotes };
}

/**
 * Извлекает переходы из функции цели `choice[1]` внутри обычного массива `G[id].c`.
 */
function extractTargetFnTransitions(sceneId, choiceIndex, label, cond, targetFn) {
  const fnSrc = Function.prototype.toString.call(targetFn);
  const branches = extractReturnBranchTargets(fnSrc);
  const transitions = [];
  const manualNotes = [];

  if (branches.length === 0) {
    transitions.push({
      from: sceneId,
      to: null,
      type: 'dynamic',
      choiceIndex,
      label,
      condition: cond,
      status: 'indeterminate',
      source: `G.${sceneId}.c[${choiceIndex}][1]`,
      note: 'Функция выбора цели c[1] не содержит статически определимых ID сцен.',
    });
    manualNotes.push({
      sceneId,
      kind: 'indeterminate-target-fn',
      detail: `Не удалось статически извлечь цель из функции G.${sceneId}.c[${choiceIndex}][1]. Требуется ручная проверка.`,
    });
    return { transitions, manualNotes };
  }

  for (const br of branches) {
    const combinedCond = [cond, br.condition].filter(Boolean).join(' && ');
    transitions.push({
      from: sceneId,
      to: br.target,
      type: combinedCond ? 'dynamic-conditional' : 'dynamic',
      choiceIndex,
      label,
      condition: combinedCond,
      status: 'ok',
      source: `G.${sceneId}.c[${choiceIndex}][1]`,
      note: 'Извлечено статически из функции c[1] без её выполнения.',
    });
  }

  manualNotes.push({
    sceneId,
    kind: 'dynamic-target-fn',
    detail: `Выбор "${label}" в сцене "${sceneId}" использует функцию цели c[1]; требуется ручная проверка условий веток.`,
  });

  return { transitions, manualNotes };
}

/**
 * Находит циклы в направленном графе переходов (игнорируя кнопки replay и записи TR).
 */
function findCycles(sceneIds, adjacency) {
  const cycles = [];
  const state = new Map(); // 0/undefined = unvisited, 1 = visiting, 2 = done
  const stack = [];
  const seen = new Set();

  const dfs = (u) => {
    state.set(u, 1);
    stack.push(u);
    const neighbors = adjacency.get(u) || [];
    for (const v of neighbors) {
      const s = state.get(v) || 0;
      if (s === 0) {
        dfs(v);
      } else if (s === 1) {
        const startIdx = stack.indexOf(v);
        if (startIdx !== -1) {
          const cycle = [...stack.slice(startIdx), v];
          const key = cycle.join('->');
          if (!seen.has(key)) {
            seen.add(key);
            cycles.push(cycle);
          }
        }
      }
    }
    stack.pop();
    state.set(u, 2);
  };

  for (const id of sceneIds) {
    if ((state.get(id) || 0) === 0) dfs(id);
  }
  return cycles;
}

/**
 * Основная функция валидации сюжетного графа.
 *
 * @param {object} data - объект из `createStoryContext()` или синтетический граф для тестов
 * @param {object} [options]
 * @param {string} [options.startId='pr0']
 * @param {string[]} [options.requiredEndings]
 * @param {Array<object>} [options.engineTransitions=[]]
 * @param {Record<string,string>} [options.endingStateNotes={}]
 */
export function validateStory(data, options = {}) {
  const startId = options.startId ?? DEFAULT_START_ID;
  const engineTransitions = options.engineTransitions ?? [];
  const endingStateNotes = options.endingStateNotes ?? {};

  const errors = [];
  const warnings = [];
  const manualReview = [];
  const transitions = [];

  const addError = (code, message, meta = {}) => errors.push({ code, message, ...meta });
  const addWarning = (code, message, meta = {}) => warnings.push({ code, message, ...meta });

  if (!isPlainObject(data) || !isPlainObject(data.G)) {
    addError('invalid-story-data', 'Объект данных сюжета не содержит корректной таблицы сцен G.');
    return {
      ok: false,
      startId,
      stats: {
        sceneCount: 0,
        trCount: 0,
        endingCount: 0,
        transitionCount: 0,
        reachableCount: 0,
        conditionalCount: 0,
        indeterminateCount: 0,
        unreachableCount: 0,
        dynamicSceneCount: 0,
        cycleCount: 0,
        multiPathSceneCount: 0,
        errorCount: errors.length,
        warningCount: warnings.length,
      },
      errors,
      warnings,
      transitions,
      reachability: {
        reachable: [],
        conditional: [],
        indeterminate: [],
        unreachable: [],
        cycles: [],
        multiPathScenes: [],
      },
      endings: [],
      manualReview,
      limitations: [],
    };
  }

  const G = data.G;
  const TR = isPlainObject(data.TR) ? data.TR : null;
  const FN = isPlainObject(data.FN) ? data.FN : null;
  const PH = isPlainObject(data.PH) ? data.PH : null;
  const I = isPlainObject(data.I) ? data.I : null;
  const sceneIds = Object.keys(G);
  const sceneIdSet = new Set(sceneIds);
  const requiredEndings = options.requiredEndings ?? (FN ? Object.keys(FN) : []);

  let dynamicSceneCount = 0;

  if (sceneIds.length === 0) {
    addError('empty-story', 'Таблица сцен G пуста.');
  }

  if (!sceneIdSet.has(startId)) {
    addError('missing-start-scene', `Стартовая сцена "${startId}" отсутствует в таблице сцен G.`, {
      sceneId: startId,
    });
  }

  // --- 1. Проверка структуры всех сцен G ---
  for (const id of sceneIds) {
    const trimmed = id.trim();
    if (!trimmed) {
      addError('empty-scene-id', 'Обнаружена сцена с пустым идентификатором в G.', { sceneId: id });
      continue;
    }
    if (trimmed !== id) {
      addError('invalid-scene-id', `Идентификатор сцены "${id}" содержит ведущие или хвостовые пробелы.`, {
        sceneId: id,
      });
    } else if (!VALID_SCENE_ID_PATTERN.test(id)) {
      addWarning(
        'unusual-scene-id',
        `Идентификатор сцены "${id}" содержит нестандартные символы (ожидались буквы, цифры и "_").`,
        { sceneId: id },
      );
    }

    const scene = G[id];
    if (!isPlainObject(scene)) {
      addError('invalid-scene-structure', `Сцена "${id}" должна быть объектом.`, { sceneId: id });
      continue;
    }

    // Проверка поля `t` (текст сцены)
    const tVal = scene.t;
    const validText =
      typeof tVal === 'function' ||
      (typeof tVal === 'string' && tVal.trim().length > 0) ||
      (Array.isArray(tVal) &&
        tVal.length > 0 &&
        tVal.every((part) => typeof part === 'function' || typeof part === 'string'));
    if (!validText) {
      addError(
        'invalid-scene-text',
        `Сцена "${id}" не имеет корректного текста t (ожидается непустой массив строк/функций, строка или функция).`,
        { sceneId: id },
      );
    }

    // Проверка поля `i` (иллюстрация сцены)
    if (scene.i !== undefined) {
      if (typeof scene.i !== 'string' || !scene.i.trim()) {
        addWarning('invalid-scene-image', `Сцена "${id}" имеет пустой или некорректный ключ иллюстрации i.`, {
          sceneId: id,
        });
      } else if ((PH || I) && !(PH && scene.i in PH) && !(I && scene.i in I)) {
        addWarning(
          'missing-scene-image-key',
          `Сцена "${id}" ссылается на ключ иллюстрации "${scene.i}", отсутствующий в PH и I.`,
          { sceneId: id, imageKey: scene.i },
        );
      }
    }

    // Проверка поля `x` (осмотры сцены, необязательное)
    if (scene.x !== undefined) {
      if (!Array.isArray(scene.x)) {
        addError('invalid-scene-inspects', `Поле x в сцене "${id}" должно быть массивом.`, { sceneId: id });
      } else {
        scene.x.forEach((insp, idx) => {
          if (!Array.isArray(insp) || insp.length < 2) {
            addError(
              'invalid-inspect-tuple',
              `Осмотр G.${id}.x[${idx}] должен быть массивом минимум из 2 элементов [название, текст].`,
              { sceneId: id, inspectIndex: idx },
            );
            return;
          }
          if (typeof insp[0] !== 'string' || !insp[0].trim()) {
            addError('invalid-inspect-label', `Осмотр G.${id}.x[${idx}][0] должен быть непустой строкой.`, {
              sceneId: id,
              inspectIndex: idx,
            });
          }
          if (typeof insp[1] !== 'string' || !insp[1].trim()) {
            addError('invalid-inspect-text', `Осмотр G.${id}.x[${idx}][1] должен быть непустой строкой.`, {
              sceneId: id,
              inspectIndex: idx,
            });
          }
        });
      }
    }

    // Проверка поля `e` (флаг конца главы/истории)
    if (scene.e !== undefined && (typeof scene.e !== 'number' || !Number.isFinite(scene.e))) {
      addError('invalid-ending-flag', `Поле e в сцене "${id}" должно быть конечным числом.`, { sceneId: id });
    }

    if (scene.e !== undefined && scene.c !== undefined) {
      addWarning(
        'ending-has-choices',
        `Сцена "${id}" помечена как окончание (e=${scene.e}), но также содержит поле c (движок игнорирует c при scene.e).`,
        { sceneId: id },
      );
    }

    // Проверка поля `on` (необязательный хук входа)
    if (scene.on !== undefined && typeof scene.on !== 'function') {
      addError('invalid-scene-hook', `Поле on в сцене "${id}" должно быть функцией.`, { sceneId: id });
    }

    // Проверка поля `c` (варианты выбора)
    if (scene.c === undefined) {
      if (scene.e === undefined) {
        addError(
          'dead-end-scene',
          `Сцена "${id}" не содержит ни вариантов выбора (c), ни флага окончания (e).`,
          { sceneId: id },
        );
      }
      continue;
    }

    if (typeof scene.c === 'function') {
      dynamicSceneCount++;
      const parsed = extractDynamicChoiceTransitions(id, scene.c);
      manualReview.push(...parsed.manualNotes);
      for (const tr of parsed.transitions) {
        if (tr.status === 'indeterminate') {
          addWarning('indeterminate-dynamic-transition', tr.note, {
            sceneId: id,
            source: tr.source,
          });
          transitions.push(tr);
          continue;
        }
        if (!sceneIdSet.has(tr.to)) {
          addError(
            'missing-target',
            `Динамический переход из "${id}" (${tr.source}) ссылается на несуществующую сцену "${tr.to}".`,
            { from: id, to: tr.to, source: tr.source },
          );
          transitions.push({ ...tr, status: 'missing-target' });
        } else {
          transitions.push(tr);
        }
      }
      continue;
    }

    if (!Array.isArray(scene.c)) {
      addError('invalid-choices-field', `Поле c в сцене "${id}" должно быть массивом или функцией.`, {
        sceneId: id,
      });
      continue;
    }

    if (scene.c.length === 0 && scene.e === undefined) {
      addError(
        'empty-choices-array',
        `Сцена "${id}" имеет пустой массив выборов c и не помечена как окончание (e).`,
        { sceneId: id },
      );
      continue;
    }

    let hasDynamicChoiceFn = false;
    scene.c.forEach((choice, idx) => {
      if (!Array.isArray(choice) || choice.length < 2 || choice.length > 7) {
        addError(
          'invalid-choice-tuple',
          `Вариант G.${id}.c[${idx}] имеет некорректный формат кортежа (ожидается массив длиной 2..7: [текст, цель, стат?, флаг?, последствие?, условие?, коллбэк?]).`,
          { sceneId: id, choiceIndex: idx },
        );
        return;
      }

      const [label, target, stat, flag, consequence, cond, cb] = choice;

      if (typeof label !== 'string' || !label.trim()) {
        addError(
          'invalid-choice-label',
          `Вариант G.${id}.c[${idx}][0] должен быть непустой строкой текста.`,
          { sceneId: id, choiceIndex: idx },
        );
      }

      if (stat !== undefined && typeof stat !== 'string') {
        addWarning('invalid-choice-stat', `Поле стата G.${id}.c[${idx}][2] должно быть строкой.`, {
          sceneId: id,
          choiceIndex: idx,
        });
      }
      if (flag !== undefined && typeof flag !== 'string') {
        addWarning('invalid-choice-flag', `Поле флага G.${id}.c[${idx}][3] должно быть строкой.`, {
          sceneId: id,
          choiceIndex: idx,
        });
      }
      if (consequence !== undefined && typeof consequence !== 'string') {
        addWarning(
          'invalid-choice-consequence',
          `Поле последствия G.${id}.c[${idx}][4] должно быть строкой.`,
          { sceneId: id, choiceIndex: idx },
        );
      }
      if (cond !== undefined && typeof cond !== 'string') {
        addWarning('invalid-choice-condition', `Поле условия G.${id}.c[${idx}][5] должно быть строкой.`, {
          sceneId: id,
          choiceIndex: idx,
        });
      }
      if (cb !== undefined && cb !== null && typeof cb !== 'function') {
        addWarning(
          'invalid-choice-callback',
          `Коллбэк G.${id}.c[${idx}][6] должен быть функцией, null или undefined.`,
          { sceneId: id, choiceIndex: idx },
        );
      }

      const condStr = typeof cond === 'string' ? cond.trim() : '';

      if (typeof target === 'function') {
        hasDynamicChoiceFn = true;
        const parsed = extractTargetFnTransitions(id, idx, String(label || ''), condStr, target);
        manualReview.push(...parsed.manualNotes);
        for (const tr of parsed.transitions) {
          if (tr.status === 'indeterminate') {
            addWarning('indeterminate-dynamic-transition', tr.note, {
              sceneId: id,
              source: tr.source,
            });
            transitions.push(tr);
          } else if (!sceneIdSet.has(tr.to)) {
            addError(
              'missing-target',
              `Условный переход G.${id}.c[${idx}][1] ссылается на несуществующую сцену "${tr.to}".`,
              { from: id, to: tr.to, choiceIndex: idx, source: tr.source },
            );
            transitions.push({ ...tr, status: 'missing-target' });
          } else {
            transitions.push(tr);
          }
        }
        return;
      }

      if (typeof target !== 'string' || !target.trim()) {
        addError(
          'invalid-target',
          `Вариант G.${id}.c[${idx}][1] содержит пустую или некорректную цель перехода.`,
          { from: id, to: target, choiceIndex: idx },
        );
        transitions.push({
          from: id,
          to: typeof target === 'string' ? target : null,
          type: condStr ? 'choice-conditional' : 'choice',
          choiceIndex: idx,
          label: String(label || ''),
          condition: condStr,
          status: 'invalid-target',
          source: `G.${id}.c[${idx}][1]`,
        });
        return;
      }

      if (!sceneIdSet.has(target)) {
        addError(
          'missing-target',
          `Вариант G.${id}.c[${idx}] ("${label}") ссылается на несуществующую сцену "${target}".`,
          { from: id, to: target, choiceIndex: idx },
        );
        transitions.push({
          from: id,
          to: target,
          type: condStr ? 'choice-conditional' : 'choice',
          choiceIndex: idx,
          label: String(label || ''),
          condition: condStr,
          status: 'missing-target',
          source: `G.${id}.c[${idx}][1]`,
        });
        return;
      }

      transitions.push({
        from: id,
        to: target,
        type: condStr ? 'choice-conditional' : 'choice',
        choiceIndex: idx,
        label: String(label || ''),
        condition: condStr,
        status: 'ok',
        source: `G.${id}.c[${idx}][1]`,
      });
    });

    if (hasDynamicChoiceFn) dynamicSceneCount++;
  }

  // --- 2. Проверка переходов движка (app.js) ---
  for (const et of engineTransitions) {
    const validFrom = sceneIdSet.has(et.from);
    const validTo = sceneIdSet.has(et.to);
    if (!validFrom || !validTo) {
      addError(
        'missing-engine-target',
        `Движковый переход "${et.from}" -> "${et.to}" (${et.source || 'engine'}) ссылается на отсутствующую сцену.`,
        { from: et.from, to: et.to, source: et.source },
      );
      transitions.push({
        from: et.from,
        to: et.to,
        type: et.type || 'engine',
        choiceIndex: null,
        label: et.label || '',
        condition: et.condition || '',
        status: 'missing-target',
        source: et.source || 'engine',
        note: et.note || '',
      });
      continue;
    }

    transitions.push({
      from: et.from,
      to: et.to,
      type: et.type || 'engine',
      choiceIndex: null,
      label: et.label || '',
      condition: et.condition || '',
      status: 'ok',
      source: et.source || 'engine',
      note: et.note || '',
    });

    if (et.type === 'engine-conditional') {
      manualReview.push({
        sceneId: et.from,
        kind: 'engine-conditional',
        detail: `Переход движка "${et.from}" -> "${et.to}" (${et.source}) зависит от условия "${et.condition || 'runtime'}".`,
      });
    }
  }

  // --- 3. Проверка переходов-иллюстраций TR ---
  const activeEdgePairs = new Set(
    transitions
      .filter((t) => ACTIVE_PROGRESS_TYPES.has(t.type) && t.status === 'ok' && t.to)
      .map((t) => `${t.from}>${t.to}`),
  );

  const trKeys = TR ? Object.keys(TR) : [];
  if (data.TR !== undefined && !TR) {
    addError('invalid-tr-table', 'Таблица переходов TR должна быть объектом.');
  }

  for (const key of trKeys) {
    const parts = key.split('>');
    if (parts.length !== 2 || !parts[0].trim() || !parts[1].trim()) {
      addError('invalid-tr-key', `Ключ TR "${key}" должен иметь формат "from>to".`, { trKey: key });
      continue;
    }
    const [from, to] = parts;
    const fromExists = sceneIdSet.has(from);
    const toExists = sceneIdSet.has(to);

    if (!fromExists) {
      addError('missing-tr-source', `Запись TR["${key}"] ссылается на несуществующую исходную сцену "${from}".`, {
        trKey: key,
        from,
        to,
      });
    }
    if (!toExists) {
      addError('missing-tr-target', `Запись TR["${key}"] ссылается на несуществующую целевую сцену "${to}".`, {
        trKey: key,
        from,
        to,
      });
    }

    const val = TR[key];
    if (!Array.isArray(val) || val.length !== 2 || typeof val[0] !== 'string' || !val[0].trim() || typeof val[1] !== 'string' || !val[1].trim()) {
      addError(
        'invalid-tr-value',
        `Значение TR["${key}"] должно быть массивом из 2 непустых строк [ключИзображения, текст].`,
        { trKey: key },
      );
    } else if ((PH || I) && !(PH && val[0] in PH) && !(I && val[0] in I)) {
      addWarning(
        'missing-tr-image-key',
        `Запись TR["${key}"] использует ключ изображения "${val[0]}", отсутствующий в PH и I.`,
        { trKey: key, imageKey: val[0] },
      );
    }

    if (fromExists && toExists && !activeEdgePairs.has(key)) {
      addWarning(
        'unused-tr-entry',
        `Запись TR["${key}"] объявлена, но прямой или движковый переход "${from}" -> "${to}" не обнаружен.`,
        { trKey: key, from, to },
      );
    }

    transitions.push({
      from,
      to,
      type: 'tr',
      choiceIndex: null,
      label: Array.isArray(val) && typeof val[1] === 'string' ? val[1].slice(0, 64) : '',
      condition: '',
      status: fromExists && toExists ? 'ok' : 'missing-target',
      source: `TR["${key}"]`,
    });
  }

  // --- 4. Анализ достижимости от стартовой сцены ---
  const unconditionalAdj = new Map();
  const knownAdj = new Map();
  const inboundMap = new Map();
  const indeterminateSources = new Set();

  for (const id of sceneIds) {
    unconditionalAdj.set(id, []);
    knownAdj.set(id, []);
    inboundMap.set(id, []);
  }

  for (const tr of transitions) {
    if (!ACTIVE_PROGRESS_TYPES.has(tr.type)) continue;
    if (tr.status === 'indeterminate') {
      indeterminateSources.add(tr.from);
      continue;
    }
    if (tr.status !== 'ok' || !tr.to || !sceneIdSet.has(tr.from) || !sceneIdSet.has(tr.to)) continue;

    knownAdj.get(tr.from).push(tr.to);
    inboundMap.get(tr.to).push(tr);

    if (UNCONDITIONAL_TYPES.has(tr.type)) {
      unconditionalAdj.get(tr.from).push(tr.to);
    }
  }

  const bfs = (adjMap) => {
    const visited = new Set();
    if (!sceneIdSet.has(startId)) return visited;
    const queue = [startId];
    visited.add(startId);
    while (queue.length > 0) {
      const curr = queue.shift();
      for (const next of adjMap.get(curr) || []) {
        if (!visited.has(next)) {
          visited.add(next);
          queue.push(next);
        }
      }
    }
    return visited;
  };

  const unconditionalReachable = bfs(unconditionalAdj);
  const allKnownReachable = bfs(knownAdj);

  const reachableIndeterminateSources = [...indeterminateSources].filter((id) =>
    allKnownReachable.has(id),
  );
  const hasActiveIndeterminateBranch = reachableIndeterminateSources.length > 0;

  const reachable = [];
  const conditional = [];
  const indeterminate = [];
  const unreachable = [];
  const sceneStatus = new Map();

  for (const id of sceneIds) {
    if (unconditionalReachable.has(id)) {
      reachable.push(id);
      sceneStatus.set(id, 'reachable');
    } else if (allKnownReachable.has(id)) {
      const inboundConds = inboundMap
        .get(id)
        .map((t) => `${t.from}${t.condition ? ` [${t.condition}]` : ` (${t.type})`}`);
      conditional.push({ id, via: [...new Set(inboundConds)] });
      sceneStatus.set(id, 'conditional');
    } else if (hasActiveIndeterminateBranch) {
      indeterminate.push({
        id,
        reason: `В графе есть достижимые неразобранные динамические переходы (${reachableIndeterminateSources.join(', ')}), которые потенциально могут вести к этой сцене.`,
      });
      sceneStatus.set(id, 'indeterminate');
    } else {
      unreachable.push(id);
      sceneStatus.set(id, 'unreachable');
    }
  }

  if (unreachable.length > 0) {
    addWarning(
      'unreachable-scenes',
      `Обнаружены недостижимые сцены из "${startId}": ${unreachable.join(', ')}.`,
      { scenes: unreachable },
    );
  }

  const cycles = findCycles(sceneIds, knownAdj);
  const multiPathScenes = sceneIds
    .map((id) => {
      const uniqueSources = [...new Set(inboundMap.get(id).map((t) => t.from))];
      return { id, inboundCount: inboundMap.get(id).length, sourceCount: uniqueSources.length, sources: uniqueSources };
    })
    .filter((entry) => entry.sourceCount >= 2);

  // --- 5. Проверка финалов FN ---
  const endings = [];
  if (data.FN === undefined || !FN) {
    addError('missing-fn-table', 'Таблица финалов FN отсутствует или не является объектом.');
  } else {
    const endingIdSet = new Set([...requiredEndings, ...Object.keys(FN)]);
    for (const endId of endingIdSet) {
      const inFN = Object.prototype.hasOwnProperty.call(FN, endId);
      const inG = sceneIdSet.has(endId);
      const entry = inFN ? FN[endId] : null;
      const validFormat =
        Array.isArray(entry) &&
        entry.length === 2 &&
        typeof entry[0] === 'string' &&
        entry[0].trim().length > 0 &&
        typeof entry[1] === 'string' &&
        entry[1].trim().length > 0;

      if (!inFN) {
        addError('missing-ending-in-fn', `Ожидаемый финал "${endId}" отсутствует в таблице FN.`, {
          endingId: endId,
        });
      } else if (!validFormat) {
        addError(
          'invalid-ending-format',
          `Финал FN["${endId}"] должен быть массивом [название, описание] с непустыми строками.`,
          { endingId: endId },
        );
      }

      if (!inG) {
        addError('missing-ending-scene', `Финал "${endId}" отсутствует в таблице сцен G.`, {
          endingId: endId,
        });
      } else if (G[endId].e !== 6) {
        addWarning(
          'ending-flag-mismatch',
          `Сцена финала "${endId}" имеет e=${G[endId].e} (для финалов истории ожидается e=6).`,
          { endingId: endId },
        );
      }

      const inbound = inG ? inboundMap.get(endId) : [];
      if (inG && inbound.length === 0) {
        addWarning(
          'ending-without-inbound',
          `Финал "${endId}" не имеет ни одного обнаруженного входящего перехода.`,
          { endingId: endId },
        );
      }

      endings.push({
        id: endId,
        title: validFormat ? entry[0] : '',
        description: validFormat ? entry[1] : '',
        inFN,
        inG,
        isFinalFlag: inG && G[endId].e === 6,
        graphReachability: inG ? sceneStatus.get(endId) : 'missing',
        inboundSources: [...new Set(inbound.map((t) => `${t.from}${t.condition ? ` [${t.condition}]` : ''}`))],
        stateRequirement:
          endingStateNotes[endId] ||
          'Достижимость при реальном прохождении зависит от игровых условий и состояния.',
      });
    }
  }

  const limitations = [
    'Статический анализ не исполняет сюжетные коллбэки (c[6]), хуки входа (scene.on) и функции UI (sh).',
    'JS-объект G не позволяет обнаружить дубликаты ключей после парсинга исходника — проверяются непустота и формат ID.',
    'Динамические сцены (функции c() и c[1]()) разбираются статически по строковым литералам и ветвям return; вычисляемая логика состояния (S.love, S.mira, S.teo, предметы, исход дуэли) требует ручной или симуляционной проверки.',
    'Переходы движка (например, кнопки конца главы e===1/2/4 и завершение дуэли в game/app.js) моделируются отдельно и помечаются типами engine / engine-conditional / replay.',
    'Записи TR являются оформлением переходов, а не самостоятельными маршрутами, поэтому они не участвуют в расчёте достижимости.',
  ];

  return {
    ok: errors.length === 0,
    startId,
    stats: {
      sceneCount: sceneIds.length,
      trCount: trKeys.length,
      endingCount: endings.length,
      transitionCount: transitions.length,
      activeTransitionCount: transitions.filter((t) => ACTIVE_PROGRESS_TYPES.has(t.type)).length,
      reachableCount: reachable.length,
      conditionalCount: conditional.length,
      indeterminateCount: indeterminate.length,
      unreachableCount: unreachable.length,
      dynamicSceneCount,
      cycleCount: cycles.length,
      multiPathSceneCount: multiPathScenes.length,
      errorCount: errors.length,
      warningCount: warnings.length,
    },
    errors,
    warnings,
    transitions,
    reachability: {
      reachable,
      conditional,
      indeterminate,
      unreachable,
      cycles,
      multiPathScenes,
    },
    endings,
    manualReview,
    limitations,
  };
}

/**
 * Безопасная загрузка актуального контекста сюжета без побочных эффектов.
 */
export function loadRealStoryContext() {
  return createStoryContext({
    save: () => {
      // Валидатор никогда не сохраняет состояние игры.
    },
  });
}

/**
 * Запуск полной валидации актуального сюжета первой части.
 */
export function validateCurrentStory() {
  const ctx = loadRealStoryContext();
  return validateStory(ctx, {
    startId: DEFAULT_START_ID,
    requiredEndings: DEFAULT_REQUIRED_ENDINGS,
    engineTransitions: DEFAULT_ENGINE_TRANSITIONS,
    endingStateNotes: DEFAULT_ENDING_STATE_NOTES,
  });
}

const REACH_LABELS_RU = {
  reachable: 'достижим безусловно',
  conditional: 'достижим условно / динамически',
  indeterminate: 'неопределён (статически не доказано)',
  unreachable: 'недостижим',
  missing: 'отсутствует в G',
};

/**
 * Форматирует результат валидации в читаемый русскоязычный отчёт.
 */
export function formatReportRu(result) {
  const lines = [];
  const s = result.stats;

  lines.push('=== Отчёт валидации сюжетного графа («Загадки Эйдемора») ===');
  lines.push(`Статус: ${result.ok ? 'УСПЕШНО (структурных ошибок нет)' : 'ОБНАРУЖЕНЫ ОШИБКИ'}`);
  lines.push('');

  lines.push('## 1. Общая статистика');
  lines.push(`- Стартовая сцена: ${result.startId}`);
  lines.push(`- Сцен в G: ${s.sceneCount}`);
  lines.push(`- Записей TR: ${s.trCount}`);
  lines.push(`- Финалов в отчёте (FN): ${s.endingCount}`);
  lines.push(`- Всего записей о переходах (включая TR и replay): ${s.transitionCount}`);
  lines.push(`- Активных сюжетных переходов (G + engine): ${s.activeTransitionCount}`);
  lines.push(`- Сцен с динамическими выборами / целями: ${s.dynamicSceneCount}`);
  lines.push(`- Достижимых безусловно: ${s.reachableCount}`);
  lines.push(`- Условно / динамически достижимых: ${s.conditionalCount}`);
  lines.push(`- С неопределённой достижимостью: ${s.indeterminateCount}`);
  lines.push(`- Недостижимых сцен: ${s.unreachableCount}`);
  lines.push(`- Обнаруженных циклов (информационно): ${s.cycleCount}`);
  lines.push(`- Сцен со сходимостью нескольких путей (2+ источников): ${s.multiPathSceneCount}`);
  lines.push(`- Ошибок: ${s.errorCount}`);
  lines.push(`- Предупреждений: ${s.warningCount}`);
  lines.push('');

  lines.push('## 2. Ошибки');
  if (result.errors.length === 0) {
    lines.push('Ошибок не обнаружено.');
  } else {
    for (const err of result.errors) {
      lines.push(`- [${err.code}] ${err.message}`);
    }
  }
  lines.push('');

  lines.push('## 3. Предупреждения');
  if (result.warnings.length === 0) {
    lines.push('Предупреждений не обнаружено.');
  } else {
    for (const warn of result.warnings) {
      lines.push(`- [${warn.code}] ${warn.message}`);
    }
  }
  lines.push('');

  lines.push('## 4. Достижимость сцен');
  lines.push(`- Недостижимые сцены (${result.reachability.unreachable.length}): ${result.reachability.unreachable.length ? result.reachability.unreachable.join(', ') : 'нет'}`);
  if (result.reachability.conditional.length > 0) {
    lines.push(`- Условно / динамически достижимые сцены (${result.reachability.conditional.length}):`);
    for (const item of result.reachability.conditional) {
      lines.push(`  • ${item.id} <- ${item.via.join('; ')}`);
    }
  } else {
    lines.push('- Условно / динамически достижимые сцены (0): нет');
  }
  if (result.reachability.indeterminate.length > 0) {
    lines.push(`- Неопределённые сцены (${result.reachability.indeterminate.length}):`);
    for (const item of result.reachability.indeterminate) {
      lines.push(`  • ${item.id}: ${item.reason}`);
    }
  } else {
    lines.push('- Неопределённые сцены (0): нет');
  }
  if (result.reachability.cycles.length > 0) {
    lines.push(`- Циклы в графе (валидные игровые петли / повторы, ${result.reachability.cycles.length}):`);
    for (const cyc of result.reachability.cycles) {
      lines.push(`  • ${cyc.join(' -> ')}`);
    }
  }
  lines.push('');

  lines.push('## 5. Финалы (FN)');
  if (result.endings.length === 0) {
    lines.push('Финалы не найдены.');
  } else {
    for (const end of result.endings) {
      const reachText = REACH_LABELS_RU[end.graphReachability] || end.graphReachability;
      lines.push(`- ${end.id} — «${end.title || 'без названия'}»`);
      lines.push(`  • В FN: ${end.inFN ? 'да' : 'нет'}, в G: ${end.inG ? 'да' : 'нет'}, флаг e=6: ${end.isFinalFlag ? 'да' : 'нет'}`);
      lines.push(`  • Графовая достижимость: ${reachText}`);
      lines.push(`  • Входящие переходы: ${end.inboundSources.length ? end.inboundSources.join('; ') : 'не найдены'}`);
      lines.push(`  • Условие состояния: ${end.stateRequirement}`);
    }
  }
  lines.push('');

  lines.push('## 6. Динамические и специальные переходы (для ручной проверки)');
  if (result.manualReview.length === 0) {
    lines.push('Специальных случаев не обнаружено.');
  } else {
    for (const note of result.manualReview) {
      lines.push(`- [${note.kind}] ${note.detail}`);
    }
  }
  lines.push('');

  lines.push('## 7. Ограничения статического анализа');
  for (const lim of result.limitations) {
    lines.push(`- ${lim}`);
  }

  return lines.join('\n');
}

function runCli() {
  const args = process.argv.slice(2);
  const asJson = args.includes('--json');
  const result = validateCurrentStory();
  if (asJson) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(formatReportRu(result));
  }
  process.exitCode = result.ok ? 0 : 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runCli();
}
