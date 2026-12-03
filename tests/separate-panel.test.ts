import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRunner } from '../src/runner';
import { page } from './helpers';

// enroutejewelry.com: a bar with only "Accept" and "Preferences". The settings
// open in a separate element beside the bar, and each category is a single
// radio button that the site's script lets visitors switch off.
const LABELS = {
  en: { manage: 'Preferences', save: 'Save My Choice', necessary: 'Strictly Required Cookies', analytics: 'Analytics and Statistics', marketing: 'Marketing and Retargeting' },
  de: { manage: 'Einstellungen', save: 'Auswahl speichern', necessary: 'Unbedingt erforderliche Cookies', analytics: 'Analyse und Statistik', marketing: 'Marketing' },
  tr: { manage: 'Tercihler', save: 'Seçimimi kaydet', necessary: 'Zorunlu çerezler', analytics: 'Analiz ve istatistik', marketing: 'Pazarlama' },
};

function setup(labels = LABELS.en, { toggles = true, panelOpen = false, removeBar = false, panelText = 'Choose the cookies you accept', sameGroup = false } = {}) {
  const radio = (id: string, label: string) => `<div><input type="radio" id="${id}" name="${sameGroup ? 'group' : id}" checked><label for="${id}">${label}</label></div>`;
  const dom = page(`
    <div id="cookies-banner" style="position: fixed"><div id="wrapper" style="position: fixed">
      <span>This website uses cookies.</span>
      <button id="accept">Accept</button><button id="manage">${labels.manage}</button>
    </div></div>
    <div id="panel" style="position: fixed" ${panelOpen ? '' : 'hidden'}><div>
      <p>${panelText}</p>
      ${radio('necessary', labels.necessary)}${radio('analytics', labels.analytics)}${radio('marketing', labels.marketing)}
      <button id="accept-all">Accept All</button><button id="save">${labels.save}</button>
    </div></div>`);
  const document = dom.window.document;
  const input = (id: string) => document.getElementById(id) as HTMLInputElement;
  const clicks: string[] = [];
  for (const button of document.querySelectorAll('button')) button.addEventListener('click', () => clicks.push(button.id));
  input('manage').addEventListener('click', () => {
    input('panel').hidden = false;
    if (removeBar) input('cookies-banner').remove();
  });
  input('save').addEventListener('click', () => { input('panel').hidden = true; });
  if (toggles) {
    for (const id of ['necessary', 'analytics', 'marketing']) {
      let on = true;
      input(id).addEventListener('click', () => { on = !on; input(id).checked = on; });
    }
  }
  const runner = createRunner(document);
  runner.setEnabled(true);
  const run = () => { for (let i = 0; i < 12; i++) runner.scan(); };
  return { dom, input, clicks, run };
}

for (const [language, labels] of Object.entries(LABELS)) {
  test(`separate panel (${language}): switches optional radios off and saves`, () => {
    const { dom, input, clicks, run } = setup(labels);
    try {
      run();
      assert.deepEqual(clicks, ['manage', 'save']);
      assert.equal(input('necessary').checked, true);
      assert.equal(input('analytics').checked, false);
      assert.equal(input('marketing').checked, false);
    } finally { dom.window.close(); }
  });
}

test('separate panel: still followed when the site removes the bar', () => {
  const { dom, clicks, run } = setup(LABELS.en, { removeBar: true });
  try { run(); assert.deepEqual(clicks, ['manage', 'save']); } finally { dom.window.close(); }
});

test('separate panel: never saves when a radio cannot be switched off', () => {
  const { dom, clicks, run } = setup(LABELS.en, { toggles: false });
  try { run(); assert.deepEqual(clicks, ['manage']); } finally { dom.window.close(); }
});

test('separate panel: a panel that was open before the click is left alone', () => {
  const { dom, input, clicks, run } = setup(LABELS.en, { panelOpen: true });
  try {
    run();
    assert.deepEqual(clicks, ['manage']);
    assert.equal(input('marketing').checked, true);
  } finally { dom.window.close(); }
});

test('separate panel: a panel that is not about cookies is left alone', () => {
  const labels = { ...LABELS.en, necessary: 'Required emails' };
  const { dom, input, clicks, run } = setup(labels, { panelText: 'Choose your newsletters' });
  try {
    run();
    assert.deepEqual(clicks, ['manage']);
    assert.equal(input('marketing').checked, true);
  } finally { dom.window.close(); }
});

test('radios that share a group are choices, not switches', () => {
  const { dom, clicks, run } = setup(LABELS.en, { sameGroup: true });
  try { run(); assert.deepEqual(clicks, ['manage']); } finally { dom.window.close(); }
});

test('a Preferences button outside a cookie interface is ignored', () => {
  const dom = page('<header style="position: fixed"><p>My account</p><button id="b">Preferences</button></header>');
  try {
    const runner = createRunner(dom.window.document);
    runner.setEnabled(true);
    assert.equal(runner.scan(), false);
  } finally { dom.window.close(); }
});
