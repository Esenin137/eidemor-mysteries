import test from 'node:test';
import assert from 'node:assert/strict';
import {
  VIEW_MODE_ORDER,
  getModeMeta,
  isOrientationMismatch,
  parseDisplayPrefs,
  serializeDisplayPrefs,
  buildDeskSummaryData,
} from './view-modes.js';
import { createStoryContext } from './story-data.js';
import { CLUES, HOTSPOTS, ITEM_ART } from './quest-meta.js';

test('view mode order matches the three approved layouts and orientations', () => {
  assert.deepEqual(VIEW_MODE_ORDER, ['pages', 'desk', 'book']);
  assert.equal(getModeMeta('pages').orientation, 'portrait');
  assert.equal(getModeMeta('desk').orientation, 'landscape');
  assert.equal(getModeMeta('book').orientation, 'landscape');
});

test('parseDisplayPrefs falls back safely on missing, empty, or corrupted storage', () => {
  const freshDesktop = parseDisplayPrefs(null, null, 1440);
  assert.equal(freshDesktop.mode, 'book');
  assert.equal(freshDesktop.mirror, false);
  assert.equal(freshDesktop.configured, false);

  const freshMobile = parseDisplayPrefs(null, null, 390);
  assert.equal(freshMobile.mode, 'pages');
  assert.equal(freshMobile.configured, false);

  const broken = parseDisplayPrefs('{not-valid-json', null, 1280);
  assert.equal(broken.mode, 'book');
  assert.equal(broken.mirror, false);
  assert.equal(broken.configured, false);

  const unknownMode = parseDisplayPrefs(JSON.stringify({ mode: 'vr', mirror: true }), null, 1280);
  assert.equal(unknownMode.mode, 'book');
  assert.equal(unknownMode.configured, false);
});

test('legacy hq_view migrates gently without forcing configured=true', () => {
  const fromMob = parseDisplayPrefs(null, 'mobile', 1440);
  assert.equal(fromMob.mode, 'pages');
  assert.equal(fromMob.configured, false);

  const fromDesk = parseDisplayPrefs(null, 'desktop', 390);
  assert.equal(fromDesk.mode, 'book');
  assert.equal(fromDesk.configured, false);
});

test('serializeDisplayPrefs and parseDisplayPrefs roundtrip mode and mirror cleanly', () => {
  const raw = serializeDisplayPrefs({ mode: 'book', mirror: true, configured: true });
  const parsed = parseDisplayPrefs(raw, null, 390);
  assert.deepEqual(parsed, { mode: 'book', mirror: true, configured: true });

  const deskRaw = serializeDisplayPrefs({ mode: 'desk', mirror: false, configured: true });
  assert.deepEqual(parseDisplayPrefs(deskRaw, null, 390), {
    mode: 'desk',
    mirror: false,
    configured: true,
  });
});

test('isOrientationMismatch detects clear portrait/landscape conflicts without false desktop alarms', () => {
  assert.equal(isOrientationMismatch('book', 390, 844), true);
  assert.equal(isOrientationMismatch('desk', 390, 844), true);
  assert.equal(isOrientationMismatch('book', 844, 390), false);
  assert.equal(isOrientationMismatch('book', 1440, 900), false);
  assert.equal(isOrientationMismatch('pages', 844, 390), true);
  assert.equal(isOrientationMismatch('pages', 390, 844), false);
  // Desktop tall window should not trigger mobile rotate warning
  assert.equal(isOrientationMismatch('pages', 1024, 900), false);
});

test('buildDeskSummaryData mirrors real game state without mutating story data', () => {
  const ctx = createStoryContext({ save: () => {} });
  const sampleState = {
    cur: 'pr1b',
    brave: 2,
    cunning: 1,
    wit: 3,
    kind: 1,
    rm: 1,
    trust: 2,
    items: ['Ключ'],
    clues: ['clue_seal_agatha'],
    ux: { 'pr1b|hs|0': 1 },
  };
  const before = JSON.stringify(sampleState);
  ctx.setState(sampleState);
  const summary = buildDeskSummaryData(sampleState, ctx, {
    itemArt: ITEM_ART,
    hotspots: HOTSPOTS,
    clues: CLUES,
  });
  assert.equal(JSON.stringify(sampleState), before);
  assert.equal(summary.traits.length, 5);
  assert.equal(summary.items.length, 1);
  assert.equal(summary.items[0].name, 'Ключ');
  assert.equal(summary.tokens.length, HOTSPOTS.pr1b.length);
  assert.equal(summary.tokens[0].visited, true);
  assert.equal(summary.totalClues, Object.keys(CLUES).length);
});

test('computeContainedImageRect preserves real aspect ratios without cropping across modes', async () => {
  const { computeContainedImageRect, projectHotspotToStage } = await import('./view-modes.js');

  // home.jpg (1024x559) inside tall desk stage (694x880)
  const deskHome = computeContainedImageRect({
    boxWidth: 694,
    boxHeight: 880,
    naturalWidth: 1024,
    naturalHeight: 559,
  });
  assert.equal(deskHome.width, 694);
  assert.ok(Math.abs(deskHome.width / deskHome.height - 1024 / 559) < 0.001);
  assert.equal(deskHome.x, 0);
  assert.ok(deskHome.y > 200);
  assert.equal(deskHome.hasFreeSpace, true);

  // shop.jpg (1024x614) inside wide book stage (700x360)
  const bookShop = computeContainedImageRect({
    boxWidth: 700,
    boxHeight: 360,
    naturalWidth: 1024,
    naturalHeight: 614,
  });
  assert.equal(bookShop.height, 360);
  assert.ok(Math.abs(bookShop.width / bookShop.height - 1024 / 614) < 0.001);
  assert.equal(bookShop.y, 0);
  assert.ok(bookShop.x > 40);
  assert.equal(bookShop.hasFreeSpace, true);

  // Exact aspect-ratio fit disables unnecessary free-space flag
  const exact = computeContainedImageRect({
    boxWidth: 800,
    boxHeight: 600,
    naturalWidth: 1200,
    naturalHeight: 900,
  });
  assert.equal(exact.isExactFit, true);
  assert.equal(exact.hasFreeSpace, false);

  // Hotspot projection maps pr0 lamp (18%, 52%) onto exact contained image rectangle
  const lamp = projectHotspotToStage({
    xPct: 18,
    yPct: 52,
    imageRect: deskHome,
    stageWidth: 694,
    stageHeight: 880,
  });
  assert.ok(Math.abs(lamp.leftPct - 18) < 0.01);
  assert.ok(lamp.y > deskHome.y && lamp.y < deskHome.y + deskHome.height);

  // Inset book page offset (12px) shifts stage projection accurately
  const insetHome = computeContainedImageRect({
    boxWidth: 660,
    boxHeight: 852,
    naturalWidth: 1024,
    naturalHeight: 559,
    offsetX: 12,
    offsetY: 12,
  });
  const owl = projectHotspotToStage({
    xPct: 46,
    yPct: 56,
    imageRect: insetHome,
    stageWidth: 684,
    stageHeight: 876,
  });
  assert.ok(Math.abs(owl.x - (12 + 0.46 * 660)) < 0.01);
  assert.ok(Math.abs(owl.y - (insetHome.y + 0.56 * insetHome.height)) < 0.01);
});

