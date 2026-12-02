import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Runner } from '../src/runner';
import { createPageWatcher, FAST_IDLE_SCANS, MAX_SCAN_DELAY_MS, SCAN_DELAY_MS } from '../src/watcher';
import { delay, page } from './helpers';

const settle = () => delay(SCAN_DELAY_MS + 80);

/** A runner that records calls and returns queued scan results. */
function fakeRunner(results: boolean[] = []) {
  const state = { enabled: false, scans: 0, times: [] as number[] };
  const runner = {
    setEnabled(value: boolean) { state.enabled = value; },
    scan() { state.scans++; state.times.push(Date.now()); return results.shift() ?? false; },
  } as Runner;
  return { runner, state };
}

function setVisibility(document: Document, value: DocumentVisibilityState) {
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => value });
  document.dispatchEvent(new document.defaultView!.Event('visibilitychange'));
}

test('start enables the runner and scans once after the delay', async () => {
  const dom = page('');
  const { runner, state } = fakeRunner();
  const watcher = createPageWatcher(dom.window.document, runner);
  try {
    watcher.start();
    assert.equal(state.enabled, true);
    assert.equal(watcher.active, true);
    assert.equal(state.scans, 0);
    await settle();
    assert.equal(state.scans, 1);
  } finally { watcher.stop(); dom.window.close(); }
});

test('a burst of mutations produces a single scan', async () => {
  const dom = page('');
  const { runner, state } = fakeRunner();
  const watcher = createPageWatcher(dom.window.document, runner);
  try {
    watcher.start();
    await settle();
    for (let i = 0; i < 5; i++) dom.window.document.body.append(dom.window.document.createElement('div'));
    await settle();
    assert.equal(state.scans, 2);
  } finally { watcher.stop(); dom.window.close(); }
});

test('keeps scanning while the runner reports an action', async () => {
  const dom = page('');
  const { runner, state } = fakeRunner([true, true, false]);
  const watcher = createPageWatcher(dom.window.document, runner);
  try {
    watcher.start();
    await delay(SCAN_DELAY_MS * 3 + 150);
    assert.equal(state.scans, 3);
    await settle();
    assert.equal(state.scans, 3);
  } finally { watcher.stop(); dom.window.close(); }
});

test('stop cancels a pending scan and ignores later mutations', async () => {
  const dom = page('');
  const { runner, state } = fakeRunner();
  const watcher = createPageWatcher(dom.window.document, runner);
  try {
    watcher.start();
    await delay(20);
    watcher.stop();
    assert.equal(state.enabled, false);
    assert.equal(watcher.active, false);
    dom.window.document.body.append(dom.window.document.createElement('div'));
    await settle();
    assert.equal(state.scans, 0);
  } finally { dom.window.close(); }
});

test('starting twice does not double the observers', async () => {
  const dom = page('');
  const { runner, state } = fakeRunner();
  const watcher = createPageWatcher(dom.window.document, runner);
  try {
    watcher.start();
    watcher.start();
    await settle();
    dom.window.document.body.append(dom.window.document.createElement('div'));
    await settle();
    assert.equal(state.scans, 2);
  } finally { watcher.stop(); dom.window.close(); }
});

test('hidden pages are not scanned until they become visible', async () => {
  const dom = page('');
  const { runner, state } = fakeRunner();
  const document = dom.window.document;
  const watcher = createPageWatcher(document, runner);
  try {
    setVisibility(document, 'hidden');
    watcher.start();
    await settle();
    assert.equal(state.scans, 0);
    setVisibility(document, 'visible');
    await settle();
    assert.equal(state.scans, 1);
  } finally { watcher.stop(); dom.window.close(); }
});

test('a page restored from the back/forward cache is rescanned', async () => {
  const dom = page('');
  const { runner, state } = fakeRunner();
  const watcher = createPageWatcher(dom.window.document, runner);
  try {
    watcher.start();
    await settle();
    dom.window.dispatchEvent(new dom.window.Event('pageshow'));
    await settle();
    assert.equal(state.scans, 2);
  } finally { watcher.stop(); dom.window.close(); }
});

test('stops for good and reports once when the context is no longer alive', async () => {
  const dom = page('');
  const { runner, state } = fakeRunner();
  let alive = true;
  let deaths = 0;
  const watcher = createPageWatcher(dom.window.document, runner, {
    isAlive: () => alive,
    onDead: () => { deaths++; },
  });
  try {
    watcher.start();
    await settle();
    assert.equal(state.scans, 1);
    alive = false;
    dom.window.document.body.append(dom.window.document.createElement('div'));
    await settle();
    assert.equal(state.scans, 1);
    assert.equal(deaths, 1);
    assert.equal(watcher.active, false);
    assert.equal(state.enabled, false);
    dom.window.document.body.append(dom.window.document.createElement('div'));
    await settle();
    assert.equal(deaths, 1);
  } finally { watcher.stop(); dom.window.close(); }
});

test('a context that dies while a scan is pending does not scan', async () => {
  const dom = page('');
  const { runner, state } = fakeRunner();
  let alive = true;
  let deaths = 0;
  const watcher = createPageWatcher(dom.window.document, runner, {
    isAlive: () => alive,
    onDead: () => { deaths++; },
  });
  try {
    watcher.start();
    await delay(20);
    alive = false;
    await settle();
    assert.equal(state.scans, 0);
    assert.equal(deaths, 1);
  } finally { watcher.stop(); dom.window.close(); }
});

/** Toggle a class on an element every 30 ms, like a carousel or an ad. */
function animate(document: Document) {
  const slide = document.createElement('div');
  document.body.append(slide);
  const timer = setInterval(() => slide.classList.toggle('active'), 30);
  return () => clearInterval(timer);
}

test('backs off on a page that only animates attributes', async () => {
  const dom = page('');
  const { runner, state } = fakeRunner();
  const watcher = createPageWatcher(dom.window.document, runner);
  const stopAnimation = animate(dom.window.document);
  try {
    watcher.start();
    await delay(2500);
    // Without backoff this would be about 2500 / 200 = 12 scans. With it, the
    // first FAST_IDLE_SCANS + 1 scans are 200 ms apart, then 400 and 800 ms:
    // scans at 200, 400, 600, 800, 1200, and 2000 ms.
    assert.equal(FAST_IDLE_SCANS, 3);
    assert.ok(state.scans >= 5 && state.scans <= 7, `scans: ${state.scans}`);
  } finally { stopAnimation(); watcher.stop(); dom.window.close(); }
});

test('never waits longer than the maximum delay', async () => {
  const dom = page('');
  const { runner, state } = fakeRunner();
  const watcher = createPageWatcher(dom.window.document, runner);
  const stopAnimation = animate(dom.window.document);
  try {
    watcher.start();
    await delay(6000);
    // Scans at 200, 400, 600, 800, 1200, 2000, 3600, then every 2000 ms.
    const gaps = state.times.slice(1).map((time, i) => time - state.times[i]);
    assert.ok(gaps.length >= 7, `gaps: ${gaps}`);
    assert.ok(gaps.at(-1)! >= MAX_SCAN_DELAY_MS - 50, `gaps: ${gaps}`);
    assert.ok(gaps.every(gap => gap <= MAX_SCAN_DELAY_MS + 150), `gaps: ${gaps}`);
  } finally { stopAnimation(); watcher.stop(); dom.window.close(); }
});

test('added nodes bring a backed-off watcher back to fast scanning', async () => {
  const dom = page('');
  const { runner, state } = fakeRunner();
  const document = dom.window.document;
  const watcher = createPageWatcher(document, runner);
  const stopAnimation = animate(document);
  try {
    watcher.start();
    await delay(1500);
    const before = state.scans;
    document.body.append(document.createElement('div'));
    await settle();
    assert.equal(state.scans, before + 1);
  } finally { stopAnimation(); watcher.stop(); dom.window.close(); }
});

test('becoming visible again resets the backoff', async () => {
  const dom = page('');
  const { runner, state } = fakeRunner();
  const document = dom.window.document;
  const watcher = createPageWatcher(document, runner);
  const stopAnimation = animate(document);
  try {
    watcher.start();
    await delay(1500);
    setVisibility(document, 'hidden');
    setVisibility(document, 'visible');
    const before = state.scans;
    await settle();
    assert.equal(state.scans, before + 1);
  } finally { stopAnimation(); watcher.stop(); dom.window.close(); }
});
