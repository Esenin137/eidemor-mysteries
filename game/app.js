import { createStoryContext } from './story-data.js';
import {
  SPEAKERS,
  ITEM_ART,
  CLUE_THREADS,
  CLUES,
  DEDUCTIONS,
  HOTSPOTS,
  SKILL_CHECKS,
  MAP_NODES,
  MAP_EDGES,
  CHARACTER_INTROS,
  CHOICE_STAGE_CUES,
  ENDING_STAGE_IMAGES,
} from './quest-meta.js';
import {
  computeSkillOdds,
  evaluateSkillRoll,
  parseDialogueBlocks,
  getAvailableDeductions,
  tryCombineClues,
  DUEL_INTENTS,
  pickEnemyIntent,
  resolveDuelTurn,
  checkBoarPuzzle,
  checkMelodyStep,
  computeQuestProgress,
  getNewCharacterIntros,
  resolveHotspotMedia,
  resolveChoiceStageCue,
  advanceIntroQueue,
} from './engine.js';
import { audio } from './audio.js';

const IMG_BASE = './%D0%98%D0%B7%D0%BE%D0%B1%D1%80%D0%B0%D0%B6%D0%B5%D0%BD%D0%B8%D1%8F/';
const LEGACY_IMG_BASE = './images/';
const imgUrl = (filename) => IMG_BASE + encodeURIComponent(filename);

const story = createStoryContext({
  save: (state) => saveState(state),
});

// UI DOM refs
const $ = (id) => document.getElementById(id);
const titleScreen = $('title-screen');
const titleBg = $('title-bg');
const gameShell = $('game-shell');
const nameInput = $('player-name');
const btnStartM = $('btn-start-m');
const btnStartF = $('btn-start-f');
const btnResume = $('btn-resume');

const stagePane = $('stage-pane');
const stageMedia = $('stage-media');
const stageLayerA = $('stage-layer-a');
const stageLayerB = $('stage-layer-b');
const stageCaption = $('stage-caption');
const charIntroEl = $('char-intro');
const particleCanvas = $('stage-particles');
const luminaMask = $('lumina-mask');
const locTitle = $('loc-title');
const locMeta = $('loc-meta');
const hotspotLayer = $('hotspot-layer');
const inspectCard = $('inspect-card');
const stageHint = $('stage-hint');
const duelStage = $('duel-stage');

const btnLumina = $('btn-lumina');
const btnMute = $('btn-mute');
const btnMenu = $('btn-menu');
const btnInstall = $('btn-install');
const titleHints = $('title-hints');
const btnViewDesktop = $('btn-view-desktop');
const btnViewMobile = $('btn-view-mobile');

const closeupBar = $('closeup-bar');
const closeupLabel = $('closeup-label');
const btnCloseupZoom = $('btn-closeup-zoom');
const btnCloseupBack = $('btn-closeup-back');

const storyHeaderLeft = $('story-header-left');
const storyHeaderRight = $('story-header-right');
const storyScroll = $('story-scroll');
const choicesArea = $('choices-area');

const dockClues = $('dock-clues');
const dockBag = $('dock-bag');
const dockMap = $('dock-map');
const dockHero = $('dock-hero');

const modalBackdrop = $('modal-backdrop');
const modalCard = $('modal-card');
const modalTitle = $('modal-title');
const modalBody = $('modal-body');
const modalClose = $('modal-close');
const toastEl = $('toast');

const lightbox = $('lightbox');
const lightboxClose = $('lightbox-close');
const lightboxImg = $('lightbox-img');
const lightboxTitle = $('lightbox-title');
const lightboxDesc = $('lightbox-desc');

// Local runtime state
let S = null;
let luminaOn = false;
let currentChoices = [];
let selectedClues = [];
let activeModal = null;
let toastTimer = null;
let currentEnemyIntent = 'strike';
let duelTurnCount = 0;
let boarAngles = { left: 0, right: 0, solved: false };
let melodySeq = [];
let melodySolved = false;
let isRolling = false;
let particleMode = 'dust';
let activeLayerKey = 'a';
let stageSwapToken = 0;
let baseStageImgKey = 'home';
let isCloseupActive = false;
let currentCloseupMedia = null;
let introQueue = [];
let introTimer = null;
let introExitTimer = null;
let choiceCueTimer = null;
let pendingChoiceCue = null;
let deferredInstallPrompt = null;
let pendingInspectNotice = null;
let lightboxFromInspect = false;
const VIEW_MODE_KEY = 'hq_view';

// Fixed particle pool (zero-GC animation loop)
const PARTICLE_COUNT = 38;
const particles = Array.from({ length: PARTICLE_COUNT }, () => ({
  x: Math.random(),
  y: Math.random(),
  r: 1 + Math.random() * 2.2,
  vy: 0.008 + Math.random() * 0.018,
  vx: (Math.random() - 0.5) * 0.008,
  alpha: 0.16 + Math.random() * 0.36,
}));

function initParticles() {
  if (!particleCanvas) return;
  const ctx = particleCanvas.getContext('2d');
  if (!ctx) return;

  const resize = () => {
    const rect = stagePane.getBoundingClientRect();
    particleCanvas.width = Math.max(1, Math.floor(rect.width));
    particleCanvas.height = Math.max(1, Math.floor(rect.height));
    positionHotspots();
  };
  resize();
  new ResizeObserver(resize).observe(stagePane);

  let last = performance.now();
  const loop = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const w = particleCanvas.width;
    const h = particleCanvas.height;
    ctx.clearRect(0, 0, w, h);

    if (document.body.dataset.state === 'playing') {
      const isIce = particleMode === 'ice';
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const p = particles[i];
        p.y += (isIce ? p.vy * 1.45 : -p.vy * 0.7) * dt;
        p.x += (p.vx + Math.sin(now * 0.0007 + i) * 0.004) * dt;
        if (p.y < -0.05) p.y = 1.05;
        if (p.y > 1.05) p.y = -0.05;
        if (p.x < -0.05) p.x = 1.05;
        if (p.x > 1.05) p.x = -0.05;
        ctx.fillStyle = isIce
          ? `rgba(166, 218, 248, ${p.alpha})`
          : `rgba(232, 194, 118, ${p.alpha})`;
        ctx.beginPath();
        ctx.arc(p.x * w, p.y * h, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

// Utilities
function showToast(msg, ms = 2600) {
  if (!toastEl) return;
  toastEl.textContent = msg;
  toastEl.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.hidden = true;
  }, ms);
}

const SAVE_SCHEMA_VERSION = 1;
const SAVE_BACKUP_KEY = 'hq_backup';

function isValidSavedState(value) {
  return !!value && typeof value === 'object' && !Array.isArray(value)
    && typeof value.n === 'string' && value.n.length <= 80
    && (value.g === undefined || value.g === 'm' || value.g === 'f');
}

function saveState(state) {
  if (!state || typeof state !== 'object' || Array.isArray(state)) return false;
  try {
    const payload = {
      ...state,
      _saveVersion: SAVE_SCHEMA_VERSION,
      _savedAt: Date.now(),
    };
    const serialized = JSON.stringify(payload);
    const previous = localStorage.getItem('hq');
    if (previous && previous !== serialized) {
      try {
        const previousState = JSON.parse(previous);
        if (isValidSavedState(previousState)) {
          localStorage.setItem(SAVE_BACKUP_KEY, previous);
        }
      } catch {
        // A failed backup must not prevent attempting the primary save.
      }
    }
    localStorage.setItem('hq', serialized);
    return true;
  } catch {
    showToast('Не удалось сохранить игру. Проверьте свободное место в памяти браузера.', 4200);
    return false;
  }
}

function getUnlockedEndings() {
  try {
    return JSON.parse(localStorage.getItem('hq_end') || '[]');
  } catch {
    return [];
  }
}

function esc(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safePlayerName(value) {
  return String(value == null ? '' : value)
    .replace(/[<>&"'\u0000-\u001f\u007f]/g, '')
    .trim()
    .slice(0, 40) || 'Путник';
}

function avatarFor(key) {
  if (key === '__RIVAL__') {
    return imgUrl(S && S.g === 'f' ? 'av_kai.jpeg' : 'av_violet.jpg');
  }
  return imgUrl(key);
}

function ensureQuestArrays(state) {
  state.clues = Array.isArray(state.clues) ? state.clues : [];
  state.deductions = Array.isArray(state.deductions) ? state.deductions : [];
  state.ux = state.ux && typeof state.ux === 'object' && !Array.isArray(state.ux) ? state.ux : {};
  state.vis = state.vis && typeof state.vis === 'object' && !Array.isArray(state.vis) ? state.vis : {};
  state.mm = Array.isArray(state.mm) ? state.mm : [];
  state.sn = state.sn && typeof state.sn === 'object' && !Array.isArray(state.sn) ? state.sn : {};
  state.inv = state.inv && typeof state.inv === 'object' && !Array.isArray(state.inv) ? state.inv : {};
  state.items = Array.isArray(state.items) ? state.items : [];
  state.fd = state.fd && typeof state.fd === 'object' && !Array.isArray(state.fd) ? state.fd : {};
  state.seenChars = Array.isArray(state.seenChars) ? state.seenChars : [];
}

function addClue(clueId, silent = false) {
  if (!clueId || !CLUES[clueId]) return false;
  ensureQuestArrays(S);
  if (S.clues.includes(clueId)) return false;
  S.clues.push(clueId);
  if (!silent) {
    audio.playClue();
    const avail = getAvailableDeductions(S.clues, S.deductions, DEDUCTIONS);
    if (avail.length > 0) {
      showToast(`Улика: «${CLUES[clueId].title}» · Можно сделать озарение [E]`, 3400);
    } else {
      showToast(`Улика записана: «${CLUES[clueId].title}»`);
    }
  }
  saveState(S);
  updateDock();
  return true;
}

function getSkillBonus(check) {
  if (!check || !S) return { bonus: 0, breakdown: [] };
  let bonus = S[check.stat] || 0;
  const breakdown = [];
  if (bonus > 0) breakdown.push(`${story.N[check.stat]} +${bonus}`);
  if (S.b === check.stat) {
    bonus += 1;
    breakdown.push('реликвия +1');
  }
  if (check.stat === 'brave' && S.inv?.glove) {
    bonus += 1;
    breakdown.push('перчатка +1');
  }
  if (check.bonusDeductions) {
    for (const did of check.bonusDeductions) {
      if ((S.deductions || []).includes(did)) {
        bonus += 1;
        breakdown.push('озарение +1');
      }
    }
  }
  // Bonus from global deductions matching this trait
  for (const d of DEDUCTIONS) {
    if ((S.deductions || []).includes(d.id) && d.bonus && d.bonus[check.stat]) {
      if (!check.bonusDeductions || !check.bonusDeductions.includes(d.id)) {
        bonus += d.bonus[check.stat];
        breakdown.push(`вывод +${d.bonus[check.stat]}`);
      }
    }
  }
  return { bonus, breakdown };
}

function findSkillCheck(label) {
  for (const [prefix, cfg] of Object.entries(SKILL_CHECKS)) {
    if (label.startsWith(prefix)) return cfg;
  }
  return null;
}

function createFreshState(name, gender) {
  const st = {
    brave: 0,
    cunning: 0,
    wit: 0,
    kind: 0,
    n: safePlayerName(name),
    f: '',
    items: [],
    inv: {},
    r: '',
    last: '',
    b: '',
    trust: 0,
    love: 0,
    mira: 0,
    teo: 0,
    g: gender === 'f' ? 'f' : 'm',
    mm: [],
    sn: {},
    ux: {},
    vis: {},
    clues: [],
    deductions: [],
    fd: {},
    seenChars: [],
  };
  return st;
}

// ==================== RENDERING ====================
function setScreen(mode) {
  document.body.dataset.state = mode;
  if (mode === 'title') {
    titleScreen.hidden = false;
    gameShell.hidden = true;
    const saved = localStorage.getItem('hq');
    btnResume.hidden = !saved;
    const endCount = getUnlockedEndings().length;
    const metaEl = $('title-meta');
    if (metaEl) {
      metaEl.textContent = endCount > 0 ? `Финалы: ${endCount} / 6` : '5 глав · 6 финалов';
    }
  } else {
    titleScreen.hidden = true;
    gameShell.hidden = false;
  }
}

const WIDE_CONTAIN_SCENES = new Set(['train_friends.jpg']);

function positionHotspots() {
  if (!hotspotLayer || !stagePane) return;
  const pins = hotspotLayer.querySelectorAll('.hotspot-pin');
  if (!pins.length) return;
  const activeLayer = stageLayerA.classList.contains('is-active') ? stageLayerA
    : stageLayerB.classList.contains('is-active') ? stageLayerB
    : null;
  const img = activeLayer ? (activeLayer.querySelector('img.stage-contain-fg') || activeLayer.querySelector('img')) : null;
  const paneRect = stagePane.getBoundingClientRect();
  if (!paneRect.width || !paneRect.height) return;

  let drawX = 0, drawY = 0, drawW = paneRect.width, drawH = paneRect.height;
  if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
    const layerRect = activeLayer.getBoundingClientRect();
    const boxW = layerRect.width || paneRect.width;
    const boxH = layerRect.height || paneRect.height;
    const offX = layerRect.left - paneRect.left;
    const offY = layerRect.top - paneRect.top;
    const isContain = activeLayer.classList.contains('is-contain-wide') || getComputedStyle(img).objectFit === 'contain';
    const natR = img.naturalWidth / img.naturalHeight;
    const boxR = boxW / boxH;
    if (isContain) {
      if (natR > boxR) {
        drawW = boxW;
        drawH = boxW / natR;
        drawX = offX;
        drawY = offY + (boxH - drawH) / 2;
      } else {
        drawH = boxH;
        drawW = boxH * natR;
        drawX = offX + (boxW - drawW) / 2;
        drawY = offY;
      }
    } else {
      if (natR > boxR) {
        drawH = boxH;
        drawW = boxH * natR;
        drawX = offX + (boxW - drawW) / 2;
        drawY = offY;
      } else {
        drawW = boxW;
        drawH = boxW / natR;
        drawX = offX;
        drawY = offY + (boxH - drawH) / 2;
      }
    }
  }

  pins.forEach((btn) => {
    const px = Number(btn.dataset.x);
    const py = Number(btn.dataset.y);
    if (!Number.isFinite(px) || !Number.isFinite(py)) return;
    const leftPct = Math.min(96, Math.max(4, ((drawX + (px / 100) * drawW) / paneRect.width) * 100));
    const topPct = Math.min(95, Math.max(6, ((drawY + (py / 100) * drawH) / paneRect.height) * 100));
    btn.style.left = `${leftPct.toFixed(2)}%`;
    btn.style.top = `${topPct.toFixed(2)}%`;
  });
}

function swapStageElement(node, isCloseup = false, captionText = '', isContainWide = false) {
  const incoming = activeLayerKey === 'a' ? stageLayerB : stageLayerA;
  const outgoing = activeLayerKey === 'a' ? stageLayerA : stageLayerB;
  activeLayerKey = activeLayerKey === 'a' ? 'b' : 'a';

  incoming.innerHTML = '';
  incoming.classList.toggle('is-closeup', isCloseup);
  incoming.classList.toggle('is-contain-wide', isContainWide && !isCloseup);
  if (node) incoming.appendChild(node);

  // Trigger crossfade cleanly on the next frame
  requestAnimationFrame(() => {
    incoming.classList.add('is-active');
    outgoing.classList.remove('is-active');
    positionHotspots();
  });

  if (captionText) {
    stageCaption.textContent = captionText;
    stageCaption.hidden = false;
  } else {
    stageCaption.hidden = true;
    stageCaption.textContent = '';
  }
  isCloseupActive = isCloseup;
  stagePane.classList.toggle('is-closeup', isCloseup);
  if (!isCloseup) {
    currentCloseupMedia = null;
  }
  updateCloseupBar();
}

function updateCloseupBar() {
  if (!closeupBar) return;
  if (isCloseupActive && currentCloseupMedia?.file) {
    closeupLabel.textContent = currentCloseupMedia.title || 'Крупный план находки';
    closeupBar.hidden = false;
  } else {
    closeupBar.hidden = true;
  }
}

function openLightbox(file, title = '', desc = '', { fromInspect = false } = {}) {
  if (!lightbox || !file) return;
  audio.playTick();
  lightboxFromInspect = fromInspect;
  lightboxImg.src = imgUrl(file);
  lightboxImg.alt = title || 'Иллюстрация';
  lightboxTitle.textContent = title || '';
  lightboxTitle.hidden = !title;
  lightboxDesc.textContent = desc || '';
  lightboxDesc.hidden = !desc;
  lightbox.hidden = false;
}

function closeLightbox() {
  if (!lightbox || lightbox.hidden) return;
  lightbox.hidden = true;
  lightboxImg.src = '';
  if (lightboxFromInspect) {
    lightboxFromInspect = false;
    closeInspectCard();
  }
}

function renderStageFile(file, { fallbackKey = null, closeup = false, caption = '' } = {}) {
  const token = ++stageSwapToken;
  if (!file) {
    const svgHtml = fallbackKey ? (typeof story.I[fallbackKey] === 'function' ? story.I[fallbackKey]() : story.I[fallbackKey]) : '';
    const wrap = document.createElement('div');
    wrap.style.width = '100%';
    wrap.style.height = '100%';
    wrap.innerHTML = svgHtml || '';
    swapStageElement(wrap, closeup, caption);
    return;
  }

  const probe = new Image();
  let triedLegacy = false;
  probe.alt = caption || locTitle.textContent || 'Иллюстрация сцены';
  probe.draggable = false;

  probe.onload = () => {
    if (token !== stageSwapToken) return;
    if (closeup) {
      currentCloseupMedia = {
        file,
        title: currentCloseupMedia?.file === file && currentCloseupMedia?.title ? currentCloseupMedia.title : (caption || 'Крупный план'),
        desc: currentCloseupMedia?.file === file ? (currentCloseupMedia?.desc || '') : '',
      };
    }
    if (WIDE_CONTAIN_SCENES.has(file) && !closeup) {
      const frag = document.createDocumentFragment();
      const bg = document.createElement('img');
      bg.src = probe.src;
      bg.alt = '';
      bg.className = 'stage-ambient-bg';
      bg.setAttribute('aria-hidden', 'true');
      probe.className = 'stage-contain-fg';
      frag.appendChild(bg);
      frag.appendChild(probe);
      swapStageElement(frag, closeup, caption, true);
    } else {
      swapStageElement(probe, closeup, caption, false);
    }
  };

  probe.onerror = () => {
    if (token !== stageSwapToken) return;
    if (!triedLegacy) {
      triedLegacy = true;
      probe.src = LEGACY_IMG_BASE + encodeURIComponent(file);
      return;
    }
    const key = fallbackKey || baseStageImgKey;
    const fallback = typeof story.I[key] === 'function' ? story.I[key]() : story.I[key];
    const wrap = document.createElement('div');
    wrap.style.width = '100%';
    wrap.style.height = '100%';
    wrap.innerHTML = fallback || '';
    swapStageElement(wrap, closeup, caption);
  };

  probe.src = imgUrl(file);
}

function renderStageImage(imgKey) {
  baseStageImgKey = imgKey;
  clearTimeout(choiceCueTimer);
  currentCloseupMedia = null;
  const file = story.PH[imgKey];
  renderStageFile(file, { fallbackKey: imgKey, closeup: false, caption: '' });
}

function restoreBaseStageImage() {
  if (!isCloseupActive) return;
  currentCloseupMedia = null;
  const file = story.PH[baseStageImgKey];
  renderStageFile(file, { fallbackKey: baseStageImgKey, closeup: false, caption: '' });
}

function clearIntroTimers() {
  clearTimeout(introTimer);
  clearTimeout(introExitTimer);
  introTimer = null;
  introExitTimer = null;
}

function hideCharacterIntro(advanceNext = false) {
  clearIntroTimers();
  if (!charIntroEl || charIntroEl.hidden) {
    if (advanceNext && introQueue.length > 0) showNextIntroCard();
    return;
  }
  charIntroEl.classList.add('is-leaving');
  introExitTimer = setTimeout(() => {
    charIntroEl.hidden = true;
    charIntroEl.classList.remove('is-leaving');
    stagePane.classList.remove('has-intro');
    if (advanceNext && introQueue.length > 0) {
      showNextIntroCard();
    }
  }, 400);
}

function showNextIntroCard() {
  if (!charIntroEl || !inspectCard.hidden || !duelStage.hidden) return;
  const { current, rest } = advanceIntroQueue(introQueue);
  introQueue = rest;
  if (!current) return;

  clearIntroTimers();
  charIntroEl.classList.remove('is-leaving');
  const isOrvin = current.avatar === 'portrait.jpg';
  const avatarHtml = isOrvin
    ? `<span class="avatar-frame is-intro"><img class="is-orvin-crop" src="${imgUrl(current.avatar)}" alt="${esc(current.name)}" /></span>`
    : `<img class="char-intro-avatar" src="${imgUrl(current.avatar)}" alt="${esc(current.name)}" />`;
  charIntroEl.innerHTML = `
    ${avatarHtml}
    <span class="char-intro-copy">
      <span class="char-intro-kicker">Знакомство</span>
      <span class="char-intro-name">${esc(current.name)}</span>
      <span class="char-intro-role">${esc(current.role)}</span>
    </span>
  `;
  charIntroEl.hidden = false;
  stagePane.classList.add('has-intro');

  introTimer = setTimeout(() => {
    hideCharacterIntro(true);
  }, 4200);
}

function queueCharacterIntros(sceneId) {
  if (!S) return;
  ensureQuestArrays(S);
  const fresh = getNewCharacterIntros(sceneId, S.seenChars, CHARACTER_INTROS, story.RN(), S.g);
  if (fresh.length === 0) return;
  fresh.forEach((ch) => {
    if (!S.seenChars.includes(ch.id)) S.seenChars.push(ch.id);
  });
  introQueue.push(...fresh);
  if (charIntroEl.hidden) {
    showNextIntroCard();
  }
}

function closeInspectCard() {
  if (inspectCard.hidden) return;
  inspectCard.hidden = true;
  stageHint.hidden = false;
  stagePane.classList.remove('is-inspecting');
  if (pendingInspectNotice) {
    const notice = pendingInspectNotice;
    pendingInspectNotice = null;
    showToast(notice, 2600);
  }
  updateCloseupBar();
}

function updateMuteIcon() {
  // Active gold highlight clearly indicates sound is ON (previously inverted!)
  btnMute.classList.toggle('is-sound-on', audio.enabled);
  btnMute.setAttribute('aria-pressed', audio.enabled ? 'true' : 'false');
  btnMute.setAttribute('aria-label', audio.enabled ? 'Выключить звук' : 'Включить звук');
  btnMute.title = audio.enabled ? 'Музыка и звуки включены [S]' : 'Звук выключен [S]';
  btnMute.innerHTML = audio.enabled
    ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 5 6 9H2v6h4l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a9 9 0 0 1 0 14"/></svg>`
    : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 5 6 9H2v6h4l5 4V5Z"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></svg>`;
}

function updateLuminaButton() {
  const unlocked = !!(S && (S.sp || S.cur === 'library' || S.cur === 'fl7' || S.cur === 'portrait' || S.cur?.startsWith('c2') || S.cur === 'sr0'));
  btnLumina.hidden = !unlocked;
  btnLumina.classList.toggle('active', luminaOn);
  stagePane.classList.toggle('lumina-active', luminaOn);
}

function updateDock() {
  if (!S) return;
  const avail = getAvailableDeductions(S.clues || [], S.deductions || [], DEDUCTIONS);
  dockClues.classList.toggle('has-alert', avail.length > 0);
  dockClues.querySelector('.dock-label').textContent = avail.length > 0
    ? `Улики (${S.clues.length}) !`
    : `Улики (${(S.clues || []).length})`;
  dockBag.querySelector('.dock-label').textContent = `Сумка (${(S.items || []).length})`;
  const houseLabel = S.f ? `${story.F[S.f][0]}` : 'Характер';
  dockHero.querySelector('.dock-label').textContent = houseLabel;
}

function renderHotspots(sceneId, sceneObj) {
  hotspotLayer.innerHTML = '';
  inspectCard.hidden = true;
  stagePane.classList.remove('is-inspecting');
  stageHint.hidden = false;
  if (sceneId === 'duel') {
    stageHint.textContent = '';
    return;
  }

  const pins = HOTSPOTS[sceneId] || [];
  let unvisited = 0;
  let luminaCount = 0;

  pins.forEach((pin, idx) => {
    const visitKey = `${sceneId}|hs|${idx}`;
    const visited = !!S.ux[visitKey];
    if (!visited && !pin.lumina) unvisited++;
    if (pin.lumina && !visited) luminaCount++;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'hotspot-pin' + (visited ? ' visited' : '') + (pin.lumina ? ' is-lumina' : '');
    btn.dataset.x = String(pin.x);
    btn.dataset.y = String(pin.y);
    btn.style.left = `${pin.x}%`;
    btn.style.top = `${pin.y}%`;
    btn.setAttribute('aria-label', pin.lumina ? `Тайная метка: ${pin.label}` : `Осмотреть: ${pin.label}`);
    btn.innerHTML = `<span class="hotspot-dot"></span><span class="hotspot-label">${esc(pin.label)}${visited ? ' · осмотрено' : ''}</span>`;
    btn.onclick = () => handleHotspotClick(sceneId, sceneObj, pin, idx, btn);
    hotspotLayer.appendChild(btn);
  });
  positionHotspots();

  const isTouchView = document.body.dataset.view === 'mobile';
  if (luminaCount > 0 && !btnLumina.hidden && !luminaOn) {
    stageHint.textContent = isTouchView
      ? `Точек осмотра: ${unvisited} · Включите Люмину — рядом скрытый знак`
      : `Точек осмотра: ${unvisited} · Включите Люмину [L] — рядом скрытый знак`;
  } else if (unvisited > 0) {
    stageHint.textContent = `Нажмите на метки на сцене для осмотра (${unvisited})`;
  } else if (pins.length > 0) {
    stageHint.textContent = 'Все детали этой сцены осмотрены';
  } else {
    stageHint.textContent = '';
  }
}

function handleHotspotClick(sceneId, sceneObj, pin, idx, btnEl) {
  const visitKey = `${sceneId}|hs|${idx}`;
  const firstTime = !S.ux[visitKey];
  S.ux[visitKey] = 1;
  btnEl.classList.add('visited');
  audio.playTick();

  let title = pin.label;
  let bodyText = pin.text || '';
  const rewards = [];

  if (pin.xIdx !== undefined && sceneObj.x && sceneObj.x[pin.xIdx]) {
    const x = sceneObj.x[pin.xIdx];
    const hasItem = !!x[2];
    const foundItem = hasItem && (pin.guaranteed || !S.inv[x[2]] || Math.random() < (x[3] || 0.7));
    if (foundItem && x[2] && !S.inv[x[2]]) {
      story.give(x[2]);
      rewards.push(`Находка: ${story.ITM[x[2]]}`);
      audio.playSuccess();
    }
    bodyText = story.fx(foundItem ? `${x[4] || x[1]}` : x[1]);
  } else {
    bodyText = story.fx(bodyText);
  }

  if (firstTime && pin.stat) {
    S[pin.stat] = (S[pin.stat] || 0) + 1;
    rewards.push(`${story.N[pin.stat]} +1`);
  }

  if (pin.clue) {
    const added = addClue(pin.clue, true);
    if (added) {
      rewards.push(`Улика: ${CLUES[pin.clue].title}`);
      audio.playClue();
    }
  }

  // Unlock secret library option note
  if (sceneId === 'library' && pin.lumina && !S.sr) {
    rewards.push('Открыт выбор: тайный корешок');
  }

  const rawMedia = resolveHotspotMedia(pin, CLUES);
  const resolvedFile = rawMedia?.file === '__RIVAL__'
    ? (S && S.g === 'f' ? 'av_kai.jpeg' : 'av_violet.jpg')
    : (rawMedia?.file || '');
  const media = resolvedFile ? { file: resolvedFile, caption: rawMedia?.caption || title } : null;

  // Keep the base location artwork untouched behind the light top-of-stage overlay!
  hideCharacterIntro(false);
  pendingInspectNotice = null;
  const savedItems = [];
  const savedClues = [];
  rewards.forEach((r) => {
    if (r.startsWith('Находка:')) savedItems.push(r.replace('Находка: ', ''));
    else if (r.startsWith('Улика:')) savedClues.push(r.replace('Улика: ', ''));
  });
  if (savedItems.length || savedClues.length) {
    const parts = [];
    if (savedItems.length) parts.push(`в сумку: «${savedItems[0]}»`);
    if (savedClues.length) parts.push(`в улики: «${savedClues[0]}»`);
    pendingInspectNotice = `Сохранено ${parts.join(' · ')}`;
  }

  const thumbHtml = media?.file
    ? `<button type="button" class="inspect-thumb-btn" id="inspect-thumb-zoom" aria-label="Рассмотреть «${esc(media.caption || title)}» на весь экран"><img src="${imgUrl(media.file)}" alt="${esc(media.caption || title)}" /></button>`
    : '';
  const fullLightboxDesc = [bodyText, rewards.length ? rewards.map((r) => `+ ${r}`).join(' · ') : ''].filter(Boolean).join('\n\n');

  inspectCard.innerHTML = `
    <div class="inspect-overlay-row">
      ${thumbHtml}
      <div class="inspect-copy">
        <div class="inspect-head">
          <h3 class="inspect-title">${esc(title)}</h3>
          <button type="button" class="icon-btn inspect-close-btn" id="inspect-close" aria-label="Закрыть и сохранить">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
        <p class="inspect-text">${esc(bodyText).replace(/\n/g, '<br>')}</p>
        <div class="inspect-overlay-meta">
          ${rewards.length ? `<span class="inspect-rewards-inline">${rewards.map((r) => `+ ${esc(r)}`).join(' · ')}</span>` : ''}
          ${media?.file ? `<button type="button" class="inspect-return" id="inspect-open-full">Рассмотреть предмет</button>` : ''}
        </div>
      </div>
    </div>
  `;
  inspectCard.hidden = false;
  stageHint.hidden = true;
  stagePane.classList.add('is-inspecting');
  $('inspect-close').onclick = () => closeInspectCard();
  const zoomBtn = $('inspect-thumb-zoom');
  const openFullBtn = $('inspect-open-full');
  const triggerFull = () => {
    if (media?.file) openLightbox(media.file, media.caption || title, fullLightboxDesc, { fromInspect: true });
  };
  if (zoomBtn) zoomBtn.onclick = triggerFull;
  if (openFullBtn) openFullBtn.onclick = triggerFull;

  saveState(S);
  updateDock();
  updateHeader();
}

function updateHeader() {
  if (!S) return;
  const progress = computeQuestProgress(S, Object.keys(CLUES).length, DEDUCTIONS.length, getUnlockedEndings().length);
  const locName = story.LOC[S.cur]?.[1] || 'Эйдемор';
  const day = S.day || '';
  storyHeaderLeft.innerHTML = `<strong>${esc(S.n)}</strong>${S.f ? ` · ${esc(story.F[S.f][0])}` : ''} · ${esc(locName)}`;
  storyHeaderRight.textContent = `Улики ${progress.clues}/${progress.totalClues} · Озарения ${progress.deductions}/${progress.totalDeductions}`;
  locTitle.textContent = locName;
  locMeta.textContent = day ? `${day}${S.sp ? ' · Люмина изучена' : ''}` : (S.sp ? 'Люмина изучена' : 'Первый курс');
}

function renderStoryBlocks(paragraphs, container) {
  const blocks = parseDialogueBlocks(paragraphs, story.RN(), SPEAKERS);
  blocks.forEach((b) => {
    if (b.type === 'dialogue') {
      const card = document.createElement('div');
      card.className = 'dialogue-card';
      const isOrvin = b.avatarKey === 'portrait.jpg';
      const avatarHtml = isOrvin
        ? `<span class="avatar-frame is-dialogue"><img class="is-orvin-crop" src="${avatarFor(b.avatarKey)}" alt="${esc(b.speaker)}" /></span>`
        : `<img class="dialogue-avatar" src="${avatarFor(b.avatarKey)}" alt="${esc(b.speaker)}" />`;
      card.innerHTML = `
        ${avatarHtml}
        <div>
          <p class="dialogue-speaker">${esc(b.speaker)}</p>
          <p class="dialogue-text">${esc(b.text)}</p>
        </div>
      `;
      container.appendChild(card);
    } else if (b.type === 'player') {
      const card = document.createElement('div');
      card.className = 'dialogue-card is-player';
      card.innerHTML = `
        <div>
          <p class="dialogue-speaker">${esc(S?.n || 'Вы')}</p>
          <p class="dialogue-text">${esc(b.text)}</p>
        </div>
      `;
      container.appendChild(card);
    } else {
      const wrap = document.createElement('div');
      wrap.className = 'prose-block';
      wrap.innerHTML = b.text
        .split('\n')
        .filter(Boolean)
        .map((p) => `<p>${esc(p)}</p>`)
        .join('');
      container.appendChild(wrap);
    }
  });
}

// ==================== PUZZLES ====================
function renderBoarPuzzle(container) {
  const box = document.createElement('div');
  box.className = 'puzzle-box';
  const update = () => {
    const ok = checkBoarPuzzle(boarAngles.left, boarAngles.right);
    boarAngles.solved = ok;
    box.innerHTML = `
      <h3 class="puzzle-title">Замок каменных кабанов</h3>
      <p class="puzzle-desc">Поверните обе каменные головы так, чтобы они смотрели друг на друга — внутрь к замку ворот.</p>
      <div class="boar-controls">
        <button type="button" class="boar-btn" id="boar-left" aria-label="Повернуть левого кабана">
          <svg class="boar-glyph" style="transform: rotate(${boarAngles.left}deg)" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M12 3l6 9-6 9-6-9 6-9Z"/>
            <path d="M12 3v6"/>
          </svg>
          <span>Левый</span>
        </button>
        <button type="button" class="boar-btn" id="boar-right" aria-label="Повернуть правого кабана">
          <svg class="boar-glyph" style="transform: rotate(${boarAngles.right}deg)" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M12 3l6 9-6 9-6-9 6-9Z"/>
            <path d="M12 3v6"/>
          </svg>
          <span>Правый</span>
        </button>
      </div>
      <p class="puzzle-status ${ok ? 'solved' : ''}">${ok ? 'Щёлк! Каменный засов открылся (+1 Ум).' : 'Головы смотрят не туда. Нажимайте, чтобы повернуть.'}</p>
    `;
    box.querySelector('#boar-left').onclick = () => {
      boarAngles.left = (boarAngles.left + 90) % 360;
      audio.playTick();
      const solvedNow = checkBoarPuzzle(boarAngles.left, boarAngles.right);
      if (solvedNow && !S.ux.gate_boar_done) {
        S.ux.gate_boar_done = 1;
        S.wit += 1;
        addClue('clue_hourglass_seal');
        audio.playSuccess();
        saveState(S);
        updateDock();
      }
      update();
    };
    box.querySelector('#boar-right').onclick = () => {
      boarAngles.right = (boarAngles.right + 90) % 360;
      audio.playTick();
      const solvedNow = checkBoarPuzzle(boarAngles.left, boarAngles.right);
      if (solvedNow && !S.ux.gate_boar_done) {
        S.ux.gate_boar_done = 1;
        S.wit += 1;
        addClue('clue_hourglass_seal');
        audio.playSuccess();
        saveState(S);
        updateDock();
      }
      update();
    };
  };
  update();
  container.appendChild(box);
}

function renderMelodyPuzzle(container) {
  const box = document.createElement('div');
  box.className = 'puzzle-box';
  const notes = [
    { id: 1, sym: 'I · Соль', name: 'Нижняя' },
    { id: 2, sym: 'II · Ля', name: 'Средняя' },
    { id: 3, sym: 'III · До', name: 'Светлая' },
    { id: 4, sym: 'IV · Ми', name: 'Высокая' },
  ];
  const render = (msg = 'Порядок на раме: I → III → II → IV. Для печати сыграйте наоборот.') => {
    box.innerHTML = `
      <h3 class="puzzle-title">Печать обратной мелодии</h3>
      <p class="puzzle-desc">Если задеть четыре знака на раме задом наперёд, проём ослабнет до выбора финала.</p>
      <div class="melody-grid">
        ${notes.map((n) => `
          <button type="button" class="note-btn" data-note="${n.id}">
            <span>${n.sym}</span>
            <small>${n.name}</small>
          </button>
        `).join('')}
      </div>
      <p class="puzzle-status ${melodySolved ? 'solved' : ''}">${esc(msg)}</p>
    `;
    box.querySelectorAll('.note-btn').forEach((b) => {
      b.onclick = () => {
        if (melodySolved) return;
        const nid = Number(b.dataset.note);
        audio.playNote(nid);
        const res = checkMelodyStep(melodySeq, nid);
        melodySeq = res.seq;
        if (res.status === 'solved') {
          melodySolved = true;
          S.ux.melody_solved = 1;
          S.wit += 2;
          addClue('clue_reverse_notes');
          audio.playDeduction();
          saveState(S);
          updateDock();
          render('Печать отозвалась золотым звоном (+2 Ум)! Теперь вы знаете обратный код.');
        } else {
          if (res.status === 'reset') audio.playFail();
          render(res.message);
        }
      };
    });
  };
  render(melodySolved ? 'Обратная мелодия уже сыграна (+2 Ум).' : undefined);
  container.appendChild(box);
}

// ==================== TACTICAL DUEL ARENA ====================
function renderDuelArena() {
  const isBoss = !!S.boss;
  const enemyName = isBoss ? story.RN() : 'Марек Колл';
  const enemyAvatar = isBoss
    ? imgUrl(S.g === 'f' ? 'av_kai.jpeg' : 'av_violet.jpg')
    : imgUrl('av_marek.jpg');
  const intent = DUEL_INTENTS[currentEnemyIntent] || DUEL_INTENTS.strike;
  const intentTitle = isBoss ? intent.bossLabel : intent.label;
  const focus = S.duelFocus || 0;

  duelStage.hidden = false;
  duelStage.innerHTML = `
    <div class="duel-fighters">
      <div class="fighter-card" id="duel-player-card">
        <div class="fighter-avatar-fallback">${esc((S.n || 'П')[0].toUpperCase())}</div>
        <h3 class="fighter-name">${esc(S.n)}</h3>
        <div class="pip-row" aria-label="Ваши силы: ${S.hp} из 3">
          ${[0, 1, 2].map((i) => `<span class="hp-pip player ${i < S.hp ? 'full' : ''}"></span>`).join('')}
        </div>
        <div class="focus-readout">Концентрация: ${focus > 0 ? `+${focus} (удар усилен)` : '0'}</div>
      </div>

      <div class="duel-vs">VS</div>

      <div class="fighter-card" id="duel-enemy-card">
        <img class="fighter-avatar" src="${enemyAvatar}" alt="${esc(enemyName)}" />
        <h3 class="fighter-name">${esc(enemyName)}</h3>
        <div class="pip-row" aria-label="Силы соперника: ${S.eh} из 3">
          ${[0, 1, 2].map((i) => `<span class="hp-pip ${i < S.eh ? 'full' : ''}"></span>`).join('')}
        </div>
        <div class="focus-readout">${isBoss ? 'Хранитель инея' : 'Капитан клуба'}</div>
      </div>
    </div>

    <div class="intent-banner">
      <div class="intent-kicker">НАМЕРЕНИЕ СОПЕРНИКА · ХОД ${duelTurnCount + 1}</div>
      <h3 class="intent-title">${esc(intentTitle)}</h3>
      <p class="intent-hint">${esc(intent.hint)}</p>
    </div>
  `;
}

function triggerDuelFX(fx) {
  const pCard = $('duel-player-card');
  const eCard = $('duel-enemy-card');
  if (fx === 'hit-enemy' || fx === 'crit-enemy') {
    audio.playHit();
    eCard?.classList.add('hit-flash');
    stagePane.classList.remove('screen-shake');
    void stagePane.offsetWidth;
    stagePane.classList.add('screen-shake');
    setTimeout(() => eCard?.classList.remove('hit-flash'), 340);
  } else if (fx === 'hit-player') {
    audio.playFail();
    pCard?.classList.add('hit-flash');
    stagePane.classList.remove('screen-shake');
    void stagePane.offsetWidth;
    stagePane.classList.add('screen-shake');
    setTimeout(() => pCard?.classList.remove('hit-flash'), 340);
  } else if (fx === 'parry') {
    audio.playParry();
    pCard?.classList.add('parry-flash');
    setTimeout(() => pCard?.classList.remove('parry-flash'), 340);
  } else {
    audio.playTick();
  }
}

function renderDuelChoices() {
  choicesArea.innerHTML = '';
  currentChoices = [];
  const actions = [
    { key: 'atk', label: 'Толчок (атака)', meta: 'Бьёт Концентрацию' },
    { key: 'shield', label: 'Щит (парирование)', meta: 'Отражает Удар · +1 конц.' },
    { key: 'trick', label: 'Ложный выпад', meta: 'Пробивает Щит' },
    { key: 'focus', label: 'Собрать концентрацию', meta: '+1 к следующему удару' },
  ];
  if (S.inv?.cone) actions.push({ key: 'cone', label: 'Бросить лиловую шишку', meta: 'Гарант. удар', item: true });
  if (S.trust > 0 && !S.hl && !S.boss) actions.push({ key: 'help', label: `Позвать ${story.RN()}`, meta: 'Помощь', item: true });
  if (S.mira >= 2 && !S.mh && !S.boss) actions.push({ key: 'mh', label: 'Подсказка Миры', meta: 'Точный удар', item: true });
  if (S.teo >= 2 && !S.th && !S.boss) actions.push({ key: 'th', label: 'Выпустить мышь Тео', meta: 'Точный удар', item: true });

  actions.forEach((act, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'choice-btn';
    btn.innerHTML = `
      <span class="choice-left">
        <span class="choice-key">${idx + 1}</span>
        <span class="choice-text">${esc(act.label)}</span>
      </span>
      <span class="choice-meta ${act.item ? 'is-item' : ''}">${esc(act.meta)}</span>
    `;
    const run = () => executeDuelAction(act.key);
    btn.onclick = run;
    choicesArea.appendChild(btn);
    currentChoices.push(run);
  });
}

function executeDuelAction(actionKey) {
  if (actionKey === 'shield') audio.playShield();
  else if (actionKey === 'focus') audio.playFocus();
  else audio.playSpellCast();

  const res = resolveDuelTurn({
    action: actionKey,
    enemyIntent: currentEnemyIntent,
    hp: S.hp,
    eh: S.eh,
    focus: S.duelFocus || 0,
    brave: S.brave,
    wit: S.wit,
    cunning: S.cunning,
    hasGlove: !!S.inv?.glove,
    isBoss: !!S.boss,
    rivalName: story.RN(),
  });

  S.hp = res.hp;
  S.eh = res.eh;
  S.duelFocus = res.focus;
  if (res.consumed === 'cone') { S.inv.cone = 0; S.u_cone = 1; }
  if (res.consumed === 'mh') S.mh = 1;
  if (res.consumed === 'th') S.th = 1;
  if (res.consumed === 'hl') S.hl = 1;

  duelTurnCount++;
  S.r = res.text;
  S._lastRollTier = res.fx === 'hit-player' ? 'fail' : res.countered ? 'ok' : '';
  triggerDuelFX(res.fx);

  if (S.eh <= 0) {
    audio.playDuelWin();
    duelStage.hidden = true;
    showScene(S.boss ? 'v4b' : 'dw');
    return;
  }
  if (S.hp <= 0) {
    audio.playDuelLose();
    duelStage.hidden = true;
    showScene(S.boss ? 'v4d' : 'dl');
    return;
  }

  currentEnemyIntent = pickEnemyIntent(duelTurnCount, !!S.boss, S.hp, S.eh);
  saveState(S);
  renderDuelArena();

  storyScroll.innerHTML = '';
  const note = document.createElement('div');
  note.className = `outcome-note ${S._lastRollTier === 'ok' ? 'is-ok' : S._lastRollTier === 'fail' ? 'is-fail' : ''}`;
  note.textContent = res.text;
  storyScroll.appendChild(note);

  const hint = document.createElement('div');
  hint.className = 'prose-block';
  hint.innerHTML = `<p>Читаете движение соперника — выберите ответное заклинание ниже. Побеждает тот, кто первым собьёт три метки силы.</p>`;
  storyScroll.appendChild(hint);

  renderDuelChoices();
}

// ==================== CORE SCENE ROUTER ====================
function showScene(id, isRestore = false) {
  if (!S || !story.G[id]) return;

  // Transition interlude text from original game
  const tk = `${S.cur}>${id}`;
  const tr = story.TR[tk];
  if (tr && S.tb !== id && !isRestore) {
    S.tb = id;
    duelStage.hidden = true;
    inspectCard.hidden = true;
    introQueue = [];
    hideCharacterIntro(false);
    clearTimeout(choiceCueTimer);
    stagePane.classList.remove('is-inspecting');
    stagePane.classList.remove('has-intro');
    audio.playPage();
    if (pendingChoiceCue?.file) {
      baseStageImgKey = tr[0];
      renderStageFile(pendingChoiceCue.file, { fallbackKey: tr[0], closeup: true, caption: pendingChoiceCue.caption });
      pendingChoiceCue = null;
    } else {
      renderStageImage(tr[0]);
    }
    hotspotLayer.innerHTML = '';
    stageHint.textContent = '';

    storyScroll.innerHTML = '';
    if (S.r) {
      const note = document.createElement('div');
      note.className = `outcome-note ${S._lastRollTier === 'ok' ? 'is-ok' : S._lastRollTier === 'fail' ? 'is-fail' : ''}`;
      note.innerHTML = esc(story.fx(S.r)).replace(/\n/g, '<br>');
      storyScroll.appendChild(note);
      S.r = '';
      S._lastRollTier = '';
    }
    renderStoryBlocks([story.fx(tr[1])], storyScroll);
    storyScroll.scrollTop = 0;

    choicesArea.innerHTML = '';
    currentChoices = [];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'choice-btn is-primary';
    btn.textContent = 'Продолжить';
    const go = () => showScene(id);
    btn.onclick = go;
    choicesArea.appendChild(btn);
    currentChoices.push(go);
    saveState(S);
    return;
  }

  S.tb = null;
  S.cur = id;
  S.exp = null;
  S.vis[id] = 1;

  if (!isRestore && story.SNP.includes(id)) {
    story.snap(id);
  }
  if (id === 'comp') S.mt = 1;
  if (id === 'r1') S.rm = 1;
  if (id === 'd0' || id === 'b0') {
    duelTurnCount = 0;
    S.duelFocus = 0;
    currentEnemyIntent = 'strike';
  }

  const scene = story.G[id];
  if (id === 'hall') S.f = story.fac();
  if (scene.on && !isRestore) scene.on();

  // Ambient day update
  if (story.DAY[id]) S.day = story.DAY[id];

  // Passive lore clues on key plot turns
  if (id === 'train') addClue('clue_whisper_train', true);
  if (id === 'corridor') addClue('clue_orvin_button', true);
  if (id === 'library') addClue('clue_door_early', true);
  if (id === 'r2') addClue('clue_dream_tower', true);
  if (id === 'c2d') addClue('clue_memory_echo', true);
  if (id === 'v1') addClue('clue_pendant_chill', true);

  // Ice / Duel / Castle atmosphere & music mood
  const isIce = /^(c2|v2|v3|b0)/.test(id);
  const isDuel = id === 'duel' || id === 'd0' || id === 'b0';
  document.body.classList.toggle('ice-mode', isIce);
  particleMode = isIce ? 'ice' : 'dust';
  audio.startAmbient(isDuel ? 'duel' : isIce ? 'ice' : 'castle');

  // Render scene artwork (with action cue beat or warm reunion ending override)
  introQueue = [];
  hideCharacterIntro(false);
  clearTimeout(choiceCueTimer);
  const endingOverride = ENDING_STAGE_IMAGES[id];
  if (endingOverride?.file) {
    baseStageImgKey = scene.i;
    renderStageFile(endingOverride.file, { fallbackKey: scene.i, closeup: true, caption: endingOverride.caption });
    pendingChoiceCue = null;
  } else if (pendingChoiceCue?.file && !isRestore) {
    const cue = pendingChoiceCue;
    pendingChoiceCue = null;
    baseStageImgKey = scene.i;
    renderStageFile(cue.file, { fallbackKey: scene.i, closeup: true, caption: cue.caption });
    choiceCueTimer = setTimeout(() => {
      if (S && S.cur === id && inspectCard.hidden && duelStage.hidden) {
        renderStageFile(story.PH[scene.i], { fallbackKey: scene.i, closeup: false, caption: '' });
      }
    }, 3600);
  } else {
    pendingChoiceCue = null;
    renderStageImage(scene.i);
  }
  updateHeader();
  updateLuminaButton();
  updateDock();
  storyScroll.innerHTML = '';

  if (S.r) {
    const note = document.createElement('div');
    note.className = `outcome-note ${S._lastRollTier === 'ok' ? 'is-ok' : S._lastRollTier === 'fail' ? 'is-fail' : ''}`;
    note.innerHTML = (S._lastDiceInfo ? `<span class="outcome-dice">${esc(S._lastDiceInfo)}</span>` : '') + esc(story.fx(S.r)).replace(/\n/g, '<br>');
    storyScroll.appendChild(note);
    S.r = '';
    S._lastDiceInfo = '';
    S._lastRollTier = '';
  }

  if (id === 'duel') {
    hotspotLayer.innerHTML = '';
    stageHint.textContent = '';
    renderDuelArena();
    const intro = document.createElement('div');
    intro.className = 'prose-block';
    intro.innerHTML = `<p>Нажмите на заклинание, чтобы ответить на намерение соперника: <b>Щит</b> отражает <b>Толчок</b>, <b>Уловка</b> пробивает <b>Щит</b>, <b>Толчок</b> сбивает <b>Концентрацию</b>.</p>`;
    storyScroll.appendChild(intro);
    renderDuelChoices();
    saveState(S);
    return;
  }

  duelStage.hidden = true;
  renderHotspots(id, scene);
  if (!isRestore && !scene.e) {
    queueCharacterIntros(id);
  }

  // Render text paragraphs + speaker dialogue cards
  const rawTx = typeof scene.t === 'function' ? scene.t() : scene.t;
  const tx = (rawTx || []).filter(Boolean).map((p) => story.fx(p));
  renderStoryBlocks(tx, storyScroll);

  // Inject interactive puzzles on key rooms
  if (id === 'gate') renderBoarPuzzle(storyScroll);
  if (id === 'portrait') renderMelodyPuzzle(storyScroll);

  storyScroll.scrollTop = 0;

  // Render choices OR ending card
  choicesArea.innerHTML = '';
  currentChoices = [];

  if (scene.e) {
    if (scene.e === 1) S.path = id;
    const endLabels = ['', 'Конец первой главы', 'Конец третьей главы', '', 'Конец четвёртой главы', '', 'Финал истории'];
    const sumHtml = story.sh(scene.e, id);
    const card = document.createElement('div');
    card.className = 'ending-banner';
    card.innerHTML = `<h3 class="ending-title">${endLabels[scene.e] || 'Конец'}</h3>${sumHtml}`;
    storyScroll.appendChild(card);

    if (scene.e === 1) {
      addPrimaryChoice('Глава вторая: новая встреча', () => showScene('r1'));
      addChoiceButton('Переиграть главу сначала', () => { story.redo('pr0'); S = story.getState(); showScene('pr0', true); });
    } else if (scene.e === 2) {
      addPrimaryChoice('Глава четвёртая: рассвет', () => showScene('c3a'));
      addChoiceButton('Переиграть ледяной ход', () => { story.redo('c2a'); S = story.getState(); showScene('c2a', true); });
    } else if (scene.e === 4) {
      addPrimaryChoice('Глава пятая: возвращение', () => showScene('v1'));
      addChoiceButton('Переиграть рассвет', () => { story.redo('c3a'); S = story.getState(); showScene('c3a', true); });
    } else {
      addPrimaryChoice('Часть 2: переписка «Сова»', () => { location.href = 'part2.html'; });
      addChoiceButton('Начать заново', () => startNewScreen());
    }
    saveState(S);
    return;
  }

  const rawChoices = typeof scene.c === 'function' ? scene.c() : scene.c;
  let visibleIndex = 0;
  rawChoices.forEach((c) => {
    if (c[5] && !isChoiceVisible(c[5])) return;
    visibleIndex++;
    const label = story.fx(c[0]);
    const checkCfg = findSkillCheck(label);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'choice-btn';

    let metaHtml = '';
    if (checkCfg) {
      const { bonus } = getSkillBonus(checkCfg);
      const odds = computeSkillOdds(checkCfg.dc, bonus);
      metaHtml = `<span class="choice-meta">${story.N[checkCfg.stat]} · ${odds}%</span>`;
    } else if (c[5]) {
      metaHtml = `<span class="choice-meta is-item">Предмет / союз</span>`;
    } else if (c[2]) {
      metaHtml = `<span class="choice-meta">+ ${story.N[c[2]]}</span>`;
    }

    btn.innerHTML = `
      <span class="choice-left">
        <span class="choice-key">${visibleIndex}</span>
        <span class="choice-text">${esc(label)}</span>
      </span>
      ${metaHtml}
    `;

    const action = () => chooseOption(c, checkCfg);
    btn.onclick = action;
    choicesArea.appendChild(btn);
    currentChoices.push(action);
  });

  saveState(S);
}

function addPrimaryChoice(label, fn) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'choice-btn is-primary';
  b.textContent = label;
  b.onclick = fn;
  choicesArea.appendChild(b);
  currentChoices.push(fn);
}

function addChoiceButton(label, fn) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'choice-btn';
  b.innerHTML = `<span class="choice-text">${esc(label)}</span>`;
  b.onclick = fn;
  choicesArea.appendChild(b);
  currentChoices.push(fn);
}

function isChoiceVisible(req) {
  if (req === '!sr') return !S.sr;
  if (req === 'rn') return S.trust > 0 && !S.hl && !S.boss;
  if (req === 'pend') return !!S.pend;
  if (req === 'sp') return !!S.sp;
  if (req === 'mi') return S.mira >= 2;
  if (req === 'te') return S.teo >= 2;
  if (req === 'mi2') return S.mira >= 2 && !S.mh && !S.boss;
  if (req === 'te2') return S.teo >= 2 && !S.th && !S.boss;
  return !!(S.inv && S.inv[req]);
}

function applyChoiceAndAdvance(c, rollResult = null) {
  const b0 = [S.mira | 0, S.teo | 0, S.trust | 0, S.love | 0];
  if (c[2]) {
    const gain = rollResult?.critical ? 2 : 1;
    S[c[2]] = (S[c[2]] || 0) + gain;
    S.last = c[2];
    if (c[4]) S.mm.push([c[2], c[4]]);
  }
  if (c[3]) {
    S[c[3]] = 1;
    if (c[3] === 'u_spell') S.flash = 1;
  }
  let msg = c[4] || '';
  if (rollResult) {
    S._lastDiceInfo = `Проверка ${story.N[rollResult.stat]}: [${rollResult.d1} + ${rollResult.d2}]${rollResult.bonus ? ` + ${rollResult.bonus}` : ''} = ${rollResult.total} против ${rollResult.dc}`;
    if (rollResult.critical) {
      S._lastRollTier = 'ok';
      msg = `Блестящий успех! ${msg}`;
    } else if (rollResult.success) {
      S._lastRollTier = 'ok';
    } else {
      S._lastRollTier = 'fail';
      msg = `${msg} (Далось нелегко, но вы не сдались — история идёт дальше.)`;
    }
  }
  S.r = msg;
  if (c[6]) c[6]();
  const dd = story.bd(b0);
  if (dd) S.r = (S.r ? S.r + '<br>' : '') + `<b>${dd}</b>`;
  const target = typeof c[1] === 'function' ? c[1]() : c[1];
  showScene(target);
}

function chooseOption(c, checkCfg) {
  if (isRolling) return;
  const label = story.fx(c[0]);
  pendingChoiceCue = resolveChoiceStageCue(label, CHOICE_STAGE_CUES);
  if (!checkCfg) {
    audio.playTick();
    applyChoiceAndAdvance(c);
    return;
  }

  // Animated 2d6 Runic Skill Check modal
  isRolling = true;
  audio.playDice();
  const { bonus, breakdown } = getSkillBonus(checkCfg);
  const d1 = 1 + Math.floor(Math.random() * 6);
  const d2 = 1 + Math.floor(Math.random() * 6);
  const res = { ...evaluateSkillRoll(d1, d2, bonus, checkCfg.dc), stat: checkCfg.stat };

  openModal(
    `Проверка: ${story.N[checkCfg.stat]}`,
    `
      <div class="dice-banner">
        <div class="die-face rolling" id="die-1">?</div>
        <div class="die-face rolling" id="die-2">?</div>
      </div>
      <p style="text-align:center;color:var(--ink-dim);font-family:var(--font-mono);font-size:0.82rem;margin:4px 0 0;">
        Сложность: ${checkCfg.dc}${breakdown.length ? ` · ${esc(breakdown.join(', '))}` : ''}
      </p>
      <p id="dice-verdict" style="text-align:center;margin:14px 0 0;font-weight:600;min-height:1.5em;"></p>
    `,
    true
  );

  setTimeout(() => {
    const el1 = $('die-1');
    const el2 = $('die-2');
    const vd = $('dice-verdict');
    if (el1) { el1.textContent = String(d1); el1.classList.remove('rolling'); }
    if (el2) { el2.textContent = String(d2); el2.classList.remove('rolling'); }
    if (vd) {
      vd.style.color = res.success ? 'var(--ok)' : 'var(--danger)';
      vd.textContent = res.critical
        ? `Критический успех (${res.total} против ${res.dc})`
        : res.success
        ? `Успех (${res.total} против ${res.dc})`
        : `Осечка с продвижением (${res.total} против ${res.dc})`;
    }
    if (res.success) audio.playSuccess();
    else audio.playFail();

    setTimeout(() => {
      closeModal();
      isRolling = false;
      applyChoiceAndAdvance(c, res);
    }, 680);
  }, 460);
}

// ==================== MODALS: EVIDENCE, BAG, MAP, HERO ====================
function openModal(title, html, compact = false) {
  modalTitle.textContent = title;
  modalBody.innerHTML = html;
  modalCard.classList.toggle('compact', compact);
  modalBackdrop.hidden = false;
  activeModal = title;
}

function closeModal() {
  modalBackdrop.hidden = true;
  activeModal = null;
  selectedClues = [];
  if (document.activeElement instanceof HTMLElement) {
    document.activeElement.blur();
  }
}

function openEvidenceBoard() {
  audio.playPage();
  selectedClues = [];
  renderEvidenceBoard();
}

function renderEvidenceBoard() {
  const clues = S.clues || [];
  const deds = S.deductions || [];
  const avail = getAvailableDeductions(clues, deds, DEDUCTIONS);

  const synthHtml = `
    <div class="clue-synth-bar">
      <span id="synth-hint">
        ${clues.length < 2
          ? 'Осматривайте сцены и находите улики, чтобы связывать их в озарения.'
          : selectedClues.length === 0
          ? `Выберите две связанные улики (${avail.length > 0 ? 'готово к открытию: ' + avail.length : 'продолжайте поиск'}).`
          : selectedClues.length === 1
          ? `Выбрана: «${esc(CLUES[selectedClues[0]].title)}». Выберите вторую улику.`
          : 'Нажмите «Связать», чтобы проверить связь.'}
      </span>
      <button type="button" class="btn-primary" id="btn-synth" style="min-height:38px;padding:6px 16px;font-size:0.86rem;" ${selectedClues.length !== 2 ? 'disabled' : ''}>
        Связать улики
      </button>
    </div>
  `;

  const clueCards = clues.length
    ? `<div class="clue-grid">${clues.map((cid) => {
        const c = CLUES[cid];
        const sel = selectedClues.includes(cid);
        const thumb = c.image
          ? `<img class="clue-card-thumb" src="${imgUrl(c.image)}" alt="${esc(c.title)}" data-zoom-file="${esc(c.image)}" data-zoom-title="${esc(c.title)}" data-zoom-desc="${esc(c.summary)}" />`
          : '';
        return `
          <button type="button" class="clue-card ${sel ? 'selected' : ''}" data-clue="${cid}">
            ${thumb}
            <span class="clue-card-thread">${esc(CLUE_THREADS[c.thread]?.title || '')}</span>
            <h4 class="clue-card-title">${esc(c.title)}</h4>
            <p class="clue-card-desc">${esc(c.summary)}</p>
          </button>
        `;
      }).join('')}</div>`
    : `<p style="color:var(--ink-dim);">Пока нет ни одной улики. Нажимайте на светящиеся метки прямо на сцене слева.</p>`;

  const dedSection = deds.length
    ? `<div class="deduction-list">
        <h3>Озарения (${deds.length} / ${DEDUCTIONS.length})</h3>
        ${deds.map((did) => {
          const d = DEDUCTIONS.find((x) => x.id === did);
          return d ? `
            <div class="deduction-item">
              <strong>${esc(d.title)}</strong>
              <div>${esc(d.summary)}</div>
              <small>${esc(d.bonusLabel)}</small>
            </div>
          ` : '';
        }).join('')}
      </div>`
    : '';

  openModal(`Доска улик · ${clues.length}/${Object.keys(CLUES).length}`, synthHtml + clueCards + dedSection);

  modalBody.querySelectorAll('.clue-card-thumb').forEach((img) => {
    img.onclick = (e) => {
      e.stopPropagation();
      openLightbox(img.dataset.zoomFile, img.dataset.zoomTitle, img.dataset.zoomDesc);
    };
  });

  modalBody.querySelectorAll('.clue-card').forEach((card) => {
    card.onclick = () => {
      const cid = card.dataset.clue;
      if (selectedClues.includes(cid)) {
        selectedClues = selectedClues.filter((x) => x !== cid);
      } else if (selectedClues.length < 2) {
        selectedClues.push(cid);
      } else {
        selectedClues = [selectedClues[1], cid];
      }
      audio.playTick();
      renderEvidenceBoard();
    };
  });

  const btnSynth = $('btn-synth');
  if (btnSynth) {
    btnSynth.onclick = () => {
      const res = tryCombineClues(selectedClues[0], selectedClues[1], S.clues, S.deductions, DEDUCTIONS);
      if (res.ok) {
        S.deductions.push(res.deduction.id);
        audio.playDeduction();
        showToast(`${res.message} (${res.deduction.bonusLabel})`, 3600);
        saveState(S);
        updateDock();
        updateHeader();
        selectedClues = [];
        renderEvidenceBoard();
      } else {
        audio.playFail();
        showToast(res.message, 2500);
      }
    };
  }
}

function openBag() {
  audio.playPage();
  const items = S.items || [];
  const spellNote = S.sp
    ? `<p style="margin:0 0 14px;color:var(--accent);font-family:var(--font-mono);font-size:0.82rem;">Изученное заклинание: Люмина — нажмите [L] на сцене, чтобы искать скрытые метки.</p>`
    : '';

  const fallbackEmblem = `<div class="item-emblem" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 3l2.6 5.3L20.5 9l-4.2 4.1 1 5.9L12 16.2 6.7 19l1-5.9L3.5 9l5.9-.7L12 3Z"/></svg></div>`;
  const zoomIcon = `<span class="item-zoom-badge" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.2" y2="16.2"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg></span>`;

  const html = items.length
    ? `${spellNote}<div class="bag-grid">${items.map((name) => {
        const art = ITEM_ART[name];
        const desc = story.DS[name] || '';
        const tw = story.TW[name] || '';
        const fullDesc = [desc, tw].filter(Boolean).join('\n\n');
        const artBlock = art
          ? `<button type="button" class="item-art-btn" data-zoom-file="${esc(art)}" data-zoom-title="${esc(name)}" data-zoom-desc="${esc(fullDesc)}" aria-label="Открыть «${esc(name)}» на весь экран"><img class="item-thumb" src="${imgUrl(art)}" alt="${esc(name)}" />${zoomIcon}</button>`
          : fallbackEmblem;
        const actionBtn = art
          ? `<button type="button" class="link-btn item-open-btn" style="text-align:left;font-size:0.82rem;" data-zoom-file="${esc(art)}" data-zoom-title="${esc(name)}" data-zoom-desc="${esc(fullDesc)}">Рассмотреть подробно</button>`
          : (tw ? `<button type="button" class="link-btn tw-btn" style="text-align:left;font-size:0.82rem;" data-tw="${esc(name)}">Осмотреть ближе</button><div class="item-tw"></div>` : '');
        return `
          <div class="item-card">
            ${artBlock}
            <div class="item-info">
              <h4 class="item-name">${esc(name)}</h4>
              ${desc ? `<p class="item-desc">${esc(desc)}</p>` : ''}
              ${actionBtn}
            </div>
          </div>
        `;
      }).join('')}</div>`
    : `${spellNote}<p style="color:var(--ink-dim);">Сумка пока пуста. Осматривайте сцены, чтобы находить реликвии и подсказки.</p>`;

  openModal(`Сумка (${items.length})`, html);
  modalBody.querySelectorAll('.item-art-btn, .item-open-btn').forEach((btn) => {
    btn.onclick = () => openLightbox(btn.dataset.zoomFile, btn.dataset.zoomTitle, btn.dataset.zoomDesc);
  });
  modalBody.querySelectorAll('.tw-btn').forEach((btn) => {
    btn.onclick = () => {
      audio.playTick();
      btn.nextElementSibling.textContent = story.TW[btn.dataset.tw] || '';
    };
  });
}

function openMap() {
  audio.playPage();
  const edgesSvg = MAP_EDGES.map(([a, b]) => {
    const na = MAP_NODES.find((n) => n.id === a);
    const nb = MAP_NODES.find((n) => n.id === b);
    if (!na || !nb) return '';
    const vis = S.vis[a] && S.vis[b];
    const stroke = vis ? 'rgba(235,190,104,0.88)' : 'rgba(226,208,174,0.28)';
    const dash = vis ? '' : ' stroke-dasharray="4 4"';
    if (a === 'portrait' && b === 'c2a') {
      return `<path d="M ${na.x} ${na.y + 8} Q ${na.x} 302 210 302 T ${nb.x} ${nb.y - 8}" fill="none" stroke="${stroke}" stroke-width="${vis ? 2.4 : 1.4}"${dash}/>`;
    }
    return `<line x1="${na.x}" y1="${na.y}" x2="${nb.x}" y2="${nb.y}" stroke="${stroke}" stroke-width="${vis ? 2.4 : 1.4}"${dash}/>`;
  }).join('');

  const nodesSvg = MAP_NODES.map((n) => {
    const visited = !!S.vis[n.id];
    const isCurrent = S.cur === n.id;
    const fill = isCurrent ? 'var(--accent)' : visited ? '#2c354c' : '#121622';
    const stroke = isCurrent ? '#fff4d6' : visited ? 'rgba(235,190,104,0.88)' : 'rgba(226,208,174,0.34)';
    return `
      <g class="map-node ${isCurrent ? 'current' : visited ? 'visited' : 'locked'}" data-node="${n.id}">
        <circle cx="${n.x}" cy="${n.y}" r="${isCurrent ? 11 : 8}" fill="${fill}" stroke="${stroke}" stroke-width="${isCurrent ? 2.6 : 1.6}"/>
        <text x="${n.x}" y="${n.y + 23}">${esc(n.label)}</text>
      </g>
    `;
  }).join('');

  openModal(
    'Карта Эйдемора',
    `<p style="color:var(--ink-dim);font-size:0.88rem;margin:0 0 12px;">Золотые точки — посещённые места. Нажмите на точку, чтобы заглянуть туда заново (текущая глава не потеряется).</p>
     <div class="map-frame">
       <img class="map-bg-img" src="${imgUrl('map_eidemor.jpg')}" alt="Старинная карта замка и подземелий Эйдемора" />
       <div class="map-vignette" aria-hidden="true"></div>
       <svg class="map-svg" viewBox="0 0 680 390" role="img" aria-label="Карта локаций">
         ${edgesSvg}
         ${nodesSvg}
       </svg>
     </div>`
  );

  modalBody.querySelectorAll('.map-node.visited').forEach((g) => {
    g.onclick = () => {
      const nid = g.dataset.node;
      if (story.G[nid]) {
        closeModal();
        showScene(nid, true);
        showToast(`Вы перешли: ${story.LOC[nid]?.[1] || nid}`);
      }
    };
  });
}

function openHeroSheet() {
  audio.playPage();
  const traitsHtml = ['brave', 'cunning', 'wit', 'kind'].map((k) => {
    const val = S[k] || 0;
    const pct = Math.min(100, val * 14);
    return `
      <div class="trait-row">
        <div class="trait-head"><span>${story.N[k]}</span><strong>${val}</strong></div>
        <div class="trait-bar"><div class="trait-fill" style="width:${pct}%"></div></div>
      </div>
    `;
  }).join('');

  const houseHtml = S.f
    ? `<p style="margin:0 0 16px;">Факультет: <strong style="color:var(--accent);">${esc(story.F[S.f][0])}</strong></p>`
    : `<p style="margin:0 0 16px;color:var(--ink-dim);">Распределение ещё впереди.</p>`;

  const rels = [
    { name: 'Мира Ольхова', val: S.mira | 0, avatar: 'av_mira.jpg', sub: story.bw(S.mira) },
    { name: 'Тео Бриггс', val: S.teo | 0, avatar: 'av_theo.jpg', sub: story.bw(S.teo) },
  ];
  if (S.rm) {
    rels.push({
      name: `${story.RN()} Ренн`,
      val: S.trust | 0,
      avatar: S.g === 'f' ? 'av_kai.jpeg' : 'av_violet.jpg',
      sub: `Доверие: ${S.trust | 0} · Симпатия: ${S.love | 0}`,
    });
  }

  const relHtml = `
    <h3 style="font-family:var(--font-display);font-size:1.3rem;margin:20px 0 10px;color:var(--accent);">Отношения</h3>
    ${rels.map((r) => `
      <div class="rel-card">
        <img class="rel-avatar" src="${imgUrl(r.avatar)}" alt="${esc(r.name)}" />
        <div class="rel-meta">
          <div class="rel-name">${esc(r.name)}</div>
          <div class="rel-sub">${esc(r.sub)}</div>
        </div>
        <div style="font-family:var(--font-mono);color:var(--accent);font-size:0.86rem;">${'♥'.repeat(Math.min(5, r.val))}${'♡'.repeat(Math.max(0, 5 - Math.min(5, r.val)))}</div>
      </div>
    `).join('')}
  `;

  const metChars = CHARACTER_INTROS.filter((ch) => (S.seenChars || []).includes(ch.id));
  const metHtml = metChars.length
    ? `
      <h3 style="font-family:var(--font-display);font-size:1.3rem;margin:20px 0 8px;color:var(--accent);">Встреченные лица</h3>
      <div class="met-grid">
        ${metChars.map((ch) => {
          const name = ch.name.replace(/\{R\}/g, story.RN());
          const avatar = ch.avatar === '__RIVAL__' ? (S.g === 'f' ? 'av_kai.jpeg' : 'av_violet.jpg') : ch.avatar;
          const isOrvin = avatar === 'portrait.jpg';
          const avatarHtml = isOrvin
            ? `<span class="avatar-frame is-met"><img class="is-orvin-crop" src="${imgUrl(avatar)}" alt="${esc(name)}" /></span>`
            : `<img src="${imgUrl(avatar)}" alt="${esc(name)}" />`;
          return `
            <div class="met-card">
              ${avatarHtml}
              <span class="met-card-name">${esc(name)}</span>
            </div>
          `;
        }).join('')}
      </div>
    `
    : '';

  openModal(esc(S.n || 'Герой'), houseHtml + traitsHtml + relHtml + metHtml, true);
}

// ==================== LIFECYCLE ====================
function beginGame(gender) {
  audio.unlock();
  const cleanName = safePlayerName(nameInput.value);
  S = createFreshState(cleanName, gender);
  ensureQuestArrays(S);
  story.setState(S);
  setScreen('playing');
  updateMuteIcon();
  audio.ensure();
  audio.playSuccess();
  showScene('pr0');
}

function resumeGame() {
  audio.unlock();
  let saved = null;
  let recoveredFromBackup = false;
  try {
    const raw = localStorage.getItem('hq');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (isValidSavedState(parsed)) saved = parsed;
    } else {
      return beginGame('m');
    }
  } catch {
    // Try the last known-good copy below.
  }
  if (!saved) {
    try {
      const backup = localStorage.getItem(SAVE_BACKUP_KEY);
      if (backup) {
        const parsedBackup = JSON.parse(backup);
        if (isValidSavedState(parsedBackup)) {
          saved = parsedBackup;
          recoveredFromBackup = true;
        }
      }
    } catch {
      // Both copies may be unavailable or malformed.
    }
  }
  if (!saved) {
    showToast('Сохранение не удалось прочитать. Исходные данные не удалены; резервная копия не найдена.', 5200);
    return;
  }
  S = saved;
  S.n = safePlayerName(S.n);
  S.r = typeof S.r === 'string' ? S.r.slice(0, 2000) : '';
  S._saveVersion = SAVE_SCHEMA_VERSION;
  ensureQuestArrays(S);
  story.setState(S);
  setScreen('playing');
  updateMuteIcon();
  audio.ensure();
  const target = S.cur && story.G[S.cur] ? S.cur : 'pr0';
  S.tb = null;
  S.cur = null;
  if (recoveredFromBackup) {
    saveState(S);
    showToast('Основное сохранение повреждено. Восстановлена резервная копия.', 5200);
  }
  showScene(target, true);
}

function startNewScreen() {
  luminaOn = false;
  introQueue = [];
  pendingChoiceCue = null;
  clearTimeout(choiceCueTimer);
  hideCharacterIntro(false);
  stageCaption.hidden = true;
  stagePane.classList.remove('lumina-active', 'is-closeup', 'is-inspecting', 'has-intro');
  document.body.classList.remove('ice-mode');
  setScreen('title');
  updateMuteIcon();
}

// ==================== EVENT WIRING ====================
btnStartM.onclick = () => beginGame('m');
btnStartF.onclick = () => beginGame('f');
btnResume.onclick = () => resumeGame();

btnLumina.onclick = () => {
  luminaOn = !luminaOn;
  updateLuminaButton();
  if (luminaOn) {
    audio.playLumina();
    showToast('Люмина активна — водите курсором по сцене');
  }
};

btnMute.onclick = () => {
  audio.toggle();
  updateMuteIcon();
};

btnMenu.onclick = () => {
  saveState(S);
  startNewScreen();
};

dockClues.onclick = () => openEvidenceBoard();
dockBag.onclick = () => openBag();
dockMap.onclick = () => openMap();
dockHero.onclick = () => openHeroSheet();

charIntroEl.onclick = () => hideCharacterIntro(true);

if (btnCloseupZoom) {
  btnCloseupZoom.onclick = () => {
    if (currentCloseupMedia?.file) {
      openLightbox(currentCloseupMedia.file, currentCloseupMedia.title, currentCloseupMedia.desc);
    }
  };
}
if (btnCloseupBack) {
  btnCloseupBack.onclick = () => {
    closeInspectCard();
    restoreBaseStageImage();
  };
}
stageMedia.addEventListener('click', () => {
  if (isCloseupActive && currentCloseupMedia?.file) {
    openLightbox(currentCloseupMedia.file, currentCloseupMedia.title, currentCloseupMedia.desc);
  }
});

if (lightboxClose) lightboxClose.onclick = () => closeLightbox();
if (lightbox) {
  lightbox.onclick = (e) => {
    if (e.target === lightbox) closeLightbox();
  };
}

modalClose.onclick = () => closeModal();
modalBackdrop.onclick = (e) => {
  if (e.target === modalBackdrop) closeModal();
};

// PWA / Standalone App Install prompt (Android/Desktop + iOS Safari guide)
const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
const isIOSDevice = () => /iphone|ipad|ipod/i.test(window.navigator.userAgent || '');

function updateInstallButton() {
  if (!btnInstall) return;
  if (isStandalone()) {
    btnInstall.hidden = true;
    return;
  }
  btnInstall.hidden = !(deferredInstallPrompt || isIOSDevice());
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  updateInstallButton();
});
window.addEventListener('appinstalled', () => {
  deferredInstallPrompt = null;
  updateInstallButton();
});
if (btnInstall) {
  btnInstall.onclick = async () => {
    if (deferredInstallPrompt) {
      await deferredInstallPrompt.prompt();
      deferredInstallPrompt = null;
      updateInstallButton();
    } else if (isIOSDevice()) {
      openModal(
        'Установка на iPhone / iPad',
        `<p style="color:var(--ink-dim);margin:0;">Игра работает как полноценное приложение прямо из Safari без магазина приложений:</p>
         <ol class="ios-install-steps">
           <li>Нажмите кнопку <strong>«Поделиться»</strong> внизу экрана Safari.</li>
           <li>Выберите пункт <strong>«На экран «Домой»»</strong>.</li>
           <li>Подтвердите — на экране появится иконка с гербом Эйдемора.</li>
         </ol>`
      );
    }
  };
}
updateInstallButton();

// ==================== PC / PHONE VIEW MODE SWITCHER ====================
function detectDefaultViewMode() {
  try {
    const saved = localStorage.getItem(VIEW_MODE_KEY);
    if (saved === 'desktop' || saved === 'mobile') return saved;
  } catch {}
  return window.innerWidth <= 900 ? 'mobile' : 'desktop';
}

function applyViewMode(mode, persist = false) {
  const safeMode = mode === 'mobile' ? 'mobile' : 'desktop';
  document.body.dataset.view = safeMode;
  if (btnViewDesktop) {
    btnViewDesktop.classList.toggle('is-active', safeMode === 'desktop');
    btnViewDesktop.setAttribute('aria-pressed', safeMode === 'desktop' ? 'true' : 'false');
  }
  if (btnViewMobile) {
    btnViewMobile.classList.toggle('is-active', safeMode === 'mobile');
    btnViewMobile.setAttribute('aria-pressed', safeMode === 'mobile' ? 'true' : 'false');
  }
  if (titleHints) {
    titleHints.textContent = safeMode === 'mobile'
      ? 'Касайтесь меток на сцене · Находки сразу сохраняются в сумку и улики'
      : 'Enter начать · 1–4 выбор · E улики · I сумка · M карта · L Люмина · S звук';
  }
  if (persist) {
    try {
      localStorage.setItem(VIEW_MODE_KEY, safeMode);
    } catch {}
  }
}

if (btnViewDesktop) btnViewDesktop.onclick = () => applyViewMode('desktop', true);
if (btnViewMobile) btnViewMobile.onclick = () => applyViewMode('mobile', true);
window.addEventListener('resize', () => {
  try {
    if (!localStorage.getItem(VIEW_MODE_KEY)) {
      applyViewMode(window.innerWidth <= 900 ? 'mobile' : 'desktop', false);
    }
  } catch {}
});
applyViewMode(detectDefaultViewMode(), false);

// Mouse parallax & Lumina lantern tracking on stage
stagePane.addEventListener('pointermove', (e) => {
  const rect = stagePane.getBoundingClientRect();
  const px = (e.clientX - rect.left) / Math.max(1, rect.width);
  const py = (e.clientY - rect.top) / Math.max(1, rect.height);
  stageMedia.style.transform = `translate(${(0.5 - px) * 10}px, ${(0.5 - py) * 8}px) scale(1.02)`;
  luminaMask.style.setProperty('--lx', `${px * 100}%`);
  luminaMask.style.setProperty('--ly', `${py * 100}%`);
});

titleScreen.addEventListener('pointermove', (e) => {
  if (!titleBg) return;
  const px = e.clientX / Math.max(1, window.innerWidth);
  const py = e.clientY / Math.max(1, window.innerHeight);
  titleBg.style.transform = `translate(${(0.5 - px) * 14}px, ${(0.5 - py) * 10}px) scale(1.04)`;
});

// Keyboard shortcuts
window.addEventListener('keydown', (e) => {
  const state = document.body.dataset.state;
  if (e.key === 'Escape') {
    if (lightbox && !lightbox.hidden) closeLightbox();
    else if (!modalBackdrop.hidden && !isRolling) closeModal();
    else if (!inspectCard.hidden) closeInspectCard();
    else if (!charIntroEl.hidden) hideCharacterIntro(true);
    return;
  }
  if (state === 'title') {
    if (e.key === 'Enter' && document.activeElement !== btnStartF) {
      beginGame('m');
    }
    return;
  }
  if (state !== 'playing' || isRolling) return;
  if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;

  const k = e.key.toLowerCase();
  if (k === 'e' || k === 'у') openEvidenceBoard();
  else if (k === 'i' || k === 'ш') openBag();
  else if (k === 'm' || k === 'ь') openMap();
  else if (k === 'c' || k === 'с') openHeroSheet();
  else if (k === 'l' || k === 'д') { if (!btnLumina.hidden) btnLumina.click(); }
  else if (k === 's' || k === 'ы') { audio.toggle(); updateMuteIcon(); }
  else if (modalBackdrop.hidden && ['1', '2', '3', '4', '5', '6', '7'].includes(e.key)) {
    const idx = Number(e.key) - 1;
    if (currentChoices[idx]) currentChoices[idx]();
  }
});

// Unlock Web Audio cleanly on first user interaction
window.addEventListener('pointerdown', () => audio.unlock(), { once: true });
window.addEventListener('keydown', () => audio.unlock(), { once: true });

// Clear any stale Service Worker registrations/caches from earlier builds
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations()
    .then((regs) => Promise.all(regs.map((r) => r.unregister())))
    .catch(() => {});
}
if (typeof caches !== 'undefined' && caches.keys) {
  caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('hogwarts-quest-')).map((k) => caches.delete(k))))
    .catch(() => {});
}

// Boot
initParticles();
updateMuteIcon();

const params = new URLSearchParams(window.location.search);
if (params.get('autostart') === '1') {
  beginGame('m');
} else {
  setScreen('title');
}
