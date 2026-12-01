import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Runner } from '../src/runner';
import { createPageWatcher, SCAN_DELAY_MS } from '../src/watcher';
import { delay, page } from './helpers';

const settle = () => delay(SCAN_DELAY_MS + 80);

/** A runner that records calls and returns queued scan results. */
function fakeRunner(results: boolean[] = []) {
  const state = { enabled: false, scans: 0 };
  const runner = {
    setEnabled(value: boolean) { state.enabled = value; },
    scan() { state.scans++; return results.shift() ?? false; },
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
