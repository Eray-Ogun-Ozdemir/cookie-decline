import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LOCALES } from '../src/locales';
import { findManageButtons } from '../src/preferences';
import { createRunner } from '../src/runner';
import { page } from './helpers';

const found = (markup: string) => {
  const dom = page(markup);
  try { return findManageButtons(dom.window.document).map(button => button.id); } finally { dom.window.close(); }
};
const dialog = (body: string) => `<div role="dialog"><p>We use cookies.</p><button id="accept">Accept</button>${body}</div>`;

/** A dialog with only "Accept" and "More options"; the second screen replaces the first. */
function run(more: string, settings: string) {
  const dom = page(`<div class="qc-cmp2-container"><div id="intro"><p>We value your privacy.</p>
    <button id="more">${more}</button><button id="accept">Accept</button></div>
    <div id="settings" hidden>${settings}<button id="accept-all">Accept all</button></div></div>`);
  try {
    const document = dom.window.document;
    const clicks: string[] = [];
    for (const button of document.querySelectorAll('button')) button.addEventListener('click', () => clicks.push(button.id));
    document.getElementById('more')!.addEventListener('click', () => {
      document.getElementById('intro')!.hidden = true;
      document.getElementById('settings')!.hidden = false;
    });
    const runner = createRunner(document);
    runner.setEnabled(true);
    for (let i = 0; i < 8; i++) runner.scan();
    const checked = [...document.querySelectorAll<HTMLInputElement>('input:checked')].map(input => input.id);
    return { clicks, checked };
  } finally { dom.window.close(); }
}

for (const [language, locale] of Object.entries(LOCALES)) {
  for (const label of locale.moreOptions) {
    test(`${language}: "${label}" opens the settings, where "reject all" is clicked`, () => {
      const result = run(label.toUpperCase(), `<button id="reject">${locale.reject[0]}</button>`);
      assert.deepEqual(result.clicks, ['more', 'reject']);
    });
  }
}

for (const save of ['SAVE &amp; EXIT', 'Speichern &amp; beenden', 'Kaydet ve çık']) {
  test(`without a reject button, optional settings are switched off before "${save}"`, () => {
    const result = run('More options', `<label><input type="checkbox" id="necessary" checked>Necessary</label>
      <label><input type="checkbox" id="marketing" checked>Marketing</label><button id="save">${save}</button>`);
    assert.deepEqual(result.clicks, ['more', 'save']);
    assert.deepEqual(result.checked, ['necessary']);
  });
}

test('an unknown setting behind "More options" is not saved', () => {
  const result = run('More options', '<label><input type="checkbox" id="x" checked>Something else</label><button id="save">Save &amp; exit</button>');
  assert.deepEqual(result.clicks, ['more']);
  assert.deepEqual(result.checked, ['x']);
});

test('"More options" outside a consent interface is ignored', () => {
  assert.deepEqual(found('<main><p>Cookie recipes</p><button id="more">More options</button></main>'), []);
  assert.deepEqual(found('<div role="dialog"><p>Share this video</p><button id="more">More options</button></div>'), []);
});

test('icon and dropdown menus named "More options" are ignored even near cookie text', () => {
  assert.deepEqual(found(dialog('<button id="icon" aria-label="More options"><svg></svg></button>')), []);
  assert.deepEqual(found(dialog('<button id="dots" aria-label="More options">⋮</button>')), []);
  for (const popup of ['menu', 'true', 'listbox']) {
    assert.deepEqual(found(dialog(`<button id="menu" aria-haspopup="${popup}">More options</button>`)), [], popup);
  }
  assert.deepEqual(found(dialog('<button id="text" aria-haspopup="dialog" aria-label="More options">More options</button>')), ['text']);
});

test('a button that names the cookie settings goes first', () => {
  assert.deepEqual(found(dialog('<button id="more">More options</button><button id="settings">Cookie settings</button>')), ['settings', 'more']);
});
