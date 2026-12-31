/**
 * Pure display-mode helpers for «Загадки Эйдемора».
 * Handles the three visual layouts of the single game state:
 *   - "pages" — «Страницы» (vertical antique book sheets)
 *   - "desk"  — «Стол с книгой» (horizontal researcher's desk)
 *   - "book"  — «Книга» (horizontal open two-page spread with central spine)
 *
 * Stored separately from the game save ("hq") so switching or corrupting
 * display settings never touches story progress.
 */

export const DISPLAY_PREFS_KEY = 'hq_display_prefs';
export const LEGACY_VIEW_MODE_KEY = 'hq_view';

export const VIEW_MODE_ORDER = ['pages', 'desk', 'book'];

export const VIEW_MODE_META = {
  pages: {
    id: 'pages',
    title: 'Страницы',
    shortLabel: 'Страницы',
    orientation: 'portrait',
    orientationLabel: 'Вертикальное',
    bodyView: 'mobile',
    description: 'Отдельные состаренные книжные листы друг под другом — удобно держать телефон вертикально.',
  },
  desk: {
    id: 'desk',
    title: 'Стол с книгой',
    shortLabel: 'Стол',
    orientation: 'landscape',
    orientationLabel: 'Горизонтальное',
    bodyView: 'desktop',
    description: 'Рабочее пространство исследователя: деревянный стол, карта, заметки, находки и книга в центре.',
  },
  book: {
    id: 'book',
    title: 'Книга',
    shortLabel: 'Книга',
    orientation: 'landscape',
    orientationLabel: 'Горизонтальное',
    bodyView: 'desktop',
    description: 'Раскрытый разворот с объёмным корешком: текст на одной странице, иллюстрация сцены — на другой.',
  },
};

export function isValidViewMode(mode) {
  return mode === 'pages' || mode === 'desk' || mode === 'book';
}

export function getModeMeta(mode) {
  return isValidViewMode(mode) ? VIEW_MODE_META[mode] : VIEW_MODE_META.book;
}

/**
 * Safely parse stored display preferences. Never throws on malformed JSON.
 * If nothing was configured yet, returns `configured: false` with a safe fallback mode.
 */
export function parseDisplayPrefs(rawPrefs, legacyViewRaw = null, viewportWidth = 1280) {
  const fallbackMode = viewportWidth <= 900 ? 'pages' : 'book';

  if (typeof rawPrefs === 'string' && rawPrefs.trim().length > 0) {
    try {
      const parsed = JSON.parse(rawPrefs);
      if (parsed && typeof parsed === 'object' && isValidViewMode(parsed.mode)) {
        return {
          mode: parsed.mode,
          mirror: Boolean(parsed.mirror),
          configured: parsed.configured !== false,
        };
      }
    } catch {
      // Corrupted JSON falls through to safe fallback below
    }
  }

  if (legacyViewRaw === 'mobile') {
    return { mode: 'pages', mirror: false, configured: false };
  }
  if (legacyViewRaw === 'desktop') {
    return { mode: 'book', mirror: false, configured: false };
  }

  return { mode: fallbackMode, mirror: false, configured: false };
}

export function serializeDisplayPrefs({ mode, mirror, configured = true }) {
  const safeMode = isValidViewMode(mode) ? mode : 'book';
  return JSON.stringify({
    version: 1,
    mode: safeMode,
    mirror: Boolean(mirror),
    configured: Boolean(configured),
  });
}

/**
 * Returns true when the current viewport orientation conflicts strongly with
 * the preferred orientation of the selected mode (only meaningful on compact/mobile sizes).
 */
export function isOrientationMismatch(mode, width, height) {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return false;
  }
  const meta = getModeMeta(mode);
  const ratio = width / height;
  if (meta.orientation === 'landscape') {
    // Only warn when clearly vertical (phones/narrow tablets)
    return ratio < 0.92;
  }
  // Portrait mode on a wide short landscape screen (e.g. rotated phone)
  return width <= 960 && height <= 560 && ratio > 1.2;
}

/**
 * Builds read-only view data for the «Стол с книгой» workspace widgets directly
 * from the active game state without inventing or modifying any game values.
 */
export function buildDeskSummaryData(state, storyCtx, meta = {}) {
  if (!state || !storyCtx) {
    return {
      traits: [],
      items: [],
      tokens: [],
      noteTitle: 'Журнал',
      noteBody: 'Осматривайте сцену, чтобы записывать наблюдения и улики.',
      clueCount: 0,
      totalClues: 0,
      locName: 'Эйдемор',
    };
  }

  const N = storyCtx.N || {};
  const traits = ['brave', 'cunning', 'wit', 'kind']
    .filter((k) => N[k])
    .map((k) => ({
      id: k,
      label: N[k],
      value: Number(state[k] || 0),
    }));

  if (state.rm) {
    let rivalName = state.g === 'f' ? 'Кай' : 'Вайолет';
    if (typeof storyCtx.RN === 'function') {
      try {
        rivalName = storyCtx.RN() || rivalName;
      } catch {
        // Fallback when storyCtx has no bound state in isolated unit calls
      }
    }
    traits.push({
      id: 'trust',
      label: `Доверие (${rivalName})`,
      value: Number(state.trust || 0),
      isRelation: true,
    });
  }

  const itemArt = meta.itemArt || {};
  const itemDescs = storyCtx.DS || {};
  const items = (Array.isArray(state.items) ? state.items : []).map((name) => ({
    name,
    art: itemArt[name] || null,
    desc: itemDescs[name] || '',
  }));

  const hotspotsMap = meta.hotspots || {};
  const curPins = Array.isArray(hotspotsMap[state.cur]) ? hotspotsMap[state.cur] : [];
  const ux = state.ux || {};
  const tokens = curPins.map((pin, idx) => ({
    idx,
    label: pin.label,
    visited: Boolean(ux[`${state.cur}|hs|${idx}`]),
    lumina: Boolean(pin.lumina),
  }));

  const cluesMap = meta.clues || {};
  const totalClues = Object.keys(cluesMap).length;
  const foundClues = Array.isArray(state.clues) ? state.clues : [];
  const lastClueId = foundClues.length > 0 ? foundClues[foundClues.length - 1] : null;
  const lastClue = lastClueId ? cluesMap[lastClueId] : null;

  const locName = storyCtx.LOC?.[state.cur]?.[1] || 'Эйдемор';

  return {
    traits,
    items,
    tokens,
    noteTitle: lastClue ? lastClue.title : 'Заметка исследователя',
    noteBody: lastClue
      ? lastClue.summary
      : (tokens.some((t) => !t.visited && !t.lumina)
        ? `В локации «${locName}» ещё есть неосмотренные детали.`
        : 'Нажимайте на метки и жетоны осмотра, чтобы собирать улики.'),
    clueCount: foundClues.length,
    totalClues,
    locName,
  };
}

/**
 * Computes the exact rendered rectangle of an image scaled with preserved
 * aspect ratio (`contain`) inside a stage box — zero cropping, zero distortion,
 * no hardcoded aspect ratio assumptions.
 */
export function computeContainedImageRect({
  boxWidth,
  boxHeight,
  naturalWidth,
  naturalHeight,
  offsetX = 0,
  offsetY = 0,
}) {
  const bw = Number(boxWidth) || 0;
  const bh = Number(boxHeight) || 0;
  const nw = Number(naturalWidth) || 0;
  const nh = Number(naturalHeight) || 0;
  const ox = Number(offsetX) || 0;
  const oy = Number(offsetY) || 0;

  if (bw <= 0 || bh <= 0 || nw <= 0 || nh <= 0) {
    return {
      x: ox,
      y: oy,
      width: Math.max(0, bw),
      height: Math.max(0, bh),
      scale: 1,
      hasFreeSpace: false,
      isExactFit: true,
    };
  }

  const natRatio = nw / nh;
  const boxRatio = bw / bh;
  let width;
  let height;
  let x;
  let y;

  if (natRatio > boxRatio) {
    width = bw;
    height = bw / natRatio;
    x = ox;
    y = oy + (bh - height) / 2;
  } else {
    height = bh;
    width = bh * natRatio;
    x = ox + (bw - width) / 2;
    y = oy;
  }

  const padX = Math.abs(bw - width);
  const padY = Math.abs(bh - height);
  const hasFreeSpace = padX > 2 || padY > 2;

  return {
    x,
    y,
    width,
    height,
    scale: width / nw,
    hasFreeSpace,
    isExactFit: !hasFreeSpace,
  };
}

/**
 * Projects original scene-relative hotspot coordinates (0..100%) onto the
 * actual rendered rectangle of the main illustration inside the stage pane.
 * Never clamps edge points artificially toward the frame border.
 */
export function projectHotspotToStage({ xPct, yPct, imageRect, stageWidth, stageHeight }) {
  const px = Number(xPct);
  const py = Number(yPct);
  const sw = Number(stageWidth) || 0;
  const sh = Number(stageHeight) || 0;
  if (!Number.isFinite(px) || !Number.isFinite(py) || !imageRect || sw <= 0 || sh <= 0) {
    return null;
  }
  const safeX = Math.min(100, Math.max(0, px));
  const safeY = Math.min(100, Math.max(0, py));
  const x = imageRect.x + (safeX / 100) * imageRect.width;
  const y = imageRect.y + (safeY / 100) * imageRect.height;
  return {
    x,
    y,
    leftPct: (x / sw) * 100,
    topPct: (y / sh) * 100,
  };
}

