import assert from 'node:assert/strict';
import { test } from 'node:test';
import { closestDeep, containsDeep, parentOf, queryAllDeep, shadowRootsIn, withShadowRootCache } from '../src/dom';
import { findNotificationDismissButtons } from '../src/notifications';
import { findRejectButtons, labelOf } from '../src/rules';
import { createRunner } from '../src/runner';
import { createPageWatcher, SCAN_DELAY_MS } from '../src/watcher';
import { banner, delay, page } from './helpers';

/** Attach an open (or closed) shadow root to a new host and fill it. */
function host(document: Document, markup: string, { id = 'usercentrics-root', mode = 'open' as ShadowRootMode, parent = document.body as Element | ShadowRoot } = {}) {
  const element = document.createElement('div');
  element.id = id;
  parent.append(element);
  const root = element.attachShadow({ mode });
  root.innerHTML = markup;
  return { element, root };
}

const ids = (elements: Element[]) => elements.map(element => element.id);

test('dom helpers cross open shadow boundaries', () => {
  const dom = page('<div id="outer"></div>');
  try {
    const document = dom.window.document;
    const outer = host(document, '<section id="inner-host"></section>', { parent: document.getElementById('outer')! });
    const inner = host(document, '<button id="deep">Deep</button>', { id: 'nested', parent: outer.root.getElementById('inner-host')! });
    const button = inner.root.getElementById('deep')!;
    assert.equal(parentOf(button), inner.element);
    assert.equal(closestDeep(button, '#outer')?.id, 'outer');
    assert.equal(containsDeep(document.getElementById('outer')!, button), true);
    assert.equal(document.getElementById('outer')!.contains(button), false);
    assert.equal(shadowRootsIn(document).length, 2);
    assert.deepEqual(ids(queryAllDeep(document, 'button')), ['deep']);
  } finally { dom.window.close(); }
});

test('shadow roots are looked up once while the cache is active', () => {
  const dom = page('');
  try {
    const document = dom.window.document;
    host(document, '<span></span>');
    withShadowRootCache(() => {
      const first = shadowRootsIn(document);
      host(document, '<span></span>', { id: 'late' });
      assert.equal(shadowRootsIn(document), first);
      assert.equal(withShadowRootCache(() => shadowRootsIn(document)), first);
    });
    assert.equal(shadowRootsIn(document).length, 2);
  } finally { dom.window.close(); }
});

test('finds a reject button inside a Usercentrics-style open shadow root', () => {
  const dom = page('');
  try {
    host(dom.window.document, banner());
    assert.deepEqual(ids(findRejectButtons(dom.window.document)), ['reject']);
  } finally { dom.window.close(); }
});

test('finds a reject button inside nested shadow roots', () => {
  const dom = page('');
  try {
    const document = dom.window.document;
    const outer = host(document, '<div id="slot"></div>', { id: 'app' });
    host(document, banner(), { id: 'consent', parent: outer.root.getElementById('slot')! });
    assert.deepEqual(ids(findRejectButtons(document)), ['reject']);
  } finally { dom.window.close(); }
});

test('a known consent host counts as cookie context even without cookie wording inside', () => {
  const dom = page('');
  try {
    host(dom.window.document, '<div><p>Your privacy choices</p><button id="reject">Reject all</button></div>');
    assert.deepEqual(ids(findRejectButtons(dom.window.document)), ['reject']);
  } finally { dom.window.close(); }
});

test('ignores an unrelated Reject all inside a shadow root', () => {
  const dom = page('');
  try {
    host(dom.window.document, '<div><p>Pending invitations</p><button id="reject">Reject all</button></div>', { id: 'inbox' });
    assert.deepEqual(findRejectButtons(dom.window.document), []);
  } finally { dom.window.close(); }
});

test('ignores a banner whose shadow host is hidden', () => {
  const dom = page('');
  try {
    const { element } = host(dom.window.document, banner());
    element.style.display = 'none';
    assert.deepEqual(findRejectButtons(dom.window.document), []);
  } finally { dom.window.close(); }
});

test('cannot see into closed shadow roots', () => {
  const dom = page('');
  try {
    host(dom.window.document, banner(), { mode: 'closed' });
    assert.deepEqual(findRejectButtons(dom.window.document), []);
  } finally { dom.window.close(); }
});

test('resolves aria-labelledby inside the shadow tree', () => {
  const dom = page('');
  try {
    const { root } = host(dom.window.document, '<span id="label">Reject all</span><button id="b" aria-labelledby="label">×</button>');
    assert.equal(labelOf(root.getElementById('b') as HTMLElement), 'Reject all');
  } finally { dom.window.close(); }
});

test('dismisses a notification prompt rendered in a shadow root', () => {
  const dom = page('');
  try {
    host(dom.window.document, `<div role="dialog"><p>Allow notifications to get the latest news.</p>
      <button id="later">Not now</button><button id="allow">Allow</button></div>`, { id: 'push-prompt' });
    assert.deepEqual(ids(findNotificationDismissButtons(dom.window.document)), ['later']);
  } finally { dom.window.close(); }
});

test('runs a manage-options flow inside a shadow root and keeps necessary cookies', () => {
  const dom = page('');
  try {
    const document = dom.window.document;
    const { root } = host(document, `<div id="consent" role="dialog">
      <p>We use cookies.</p>
      <div id="intro"><button id="manage">Manage preferences</button><button id="accept">Accept all</button></div>
      <section id="options" hidden>
        <label>Necessary cookies <input id="necessary" type="checkbox" checked disabled></label>
        <label>Marketing <input id="marketing" type="checkbox" checked></label>
        <label>Analytics <input id="analytics" type="checkbox" checked></label>
        <button id="save">Save preferences</button>
      </section></div>`);
    const input = (id: string) => root.getElementById(id) as HTMLInputElement;
    let saved = 0;
    let accepted = 0;
    root.getElementById('manage')!.addEventListener('click', () => {
      root.getElementById('intro')!.hidden = true;
      root.getElementById('options')!.hidden = false;
    });
    root.getElementById('accept')!.addEventListener('click', () => accepted++);
    root.getElementById('save')!.addEventListener('click', () => { saved++; root.getElementById('consent')!.hidden = true; });
    const runner = createRunner(document);
    runner.setEnabled(true);
    for (let i = 0; i < 4; i++) assert.equal(runner.scan(), true);
    assert.equal(runner.scan(), false);
    assert.equal(saved, 1);
    assert.equal(accepted, 0);
    assert.equal(input('necessary').checked, true);
    assert.equal(input('marketing').checked, false);
    assert.equal(input('analytics').checked, false);
  } finally { dom.window.close(); }
});

test('the watcher notices a banner filled into an existing shadow root later', async () => {
  const dom = page('');
  const document = dom.window.document;
  const runner = createRunner(document);
  const watcher = createPageWatcher(document, runner);
  try {
    let rejects = 0;
    const { root } = host(document, '');
    watcher.start();
    await delay(SCAN_DELAY_MS + 80);
    root.innerHTML = banner();
    root.getElementById('reject')!.addEventListener('click', () => rejects++);
    await delay(SCAN_DELAY_MS + 80);
    assert.equal(rejects, 1);
  } finally { watcher.stop(); dom.window.close(); }
});

test('the watcher notices a shadow host added after start', async () => {
  const dom = page('');
  const document = dom.window.document;
  const watcher = createPageWatcher(document, createRunner(document));
  try {
    let rejects = 0;
    watcher.start();
    await delay(SCAN_DELAY_MS + 80);
    const { root } = host(document, '');
    await delay(SCAN_DELAY_MS + 80);
    root.innerHTML = banner();
    root.getElementById('reject')!.addEventListener('click', () => rejects++);
    await delay(SCAN_DELAY_MS + 80);
    assert.equal(rejects, 1);
  } finally { watcher.stop(); dom.window.close(); }
});
