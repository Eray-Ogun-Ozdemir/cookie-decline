import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findManageButtons } from '../src/preferences';
import { findRejectButtons, labelOf } from '../src/rules';
import { createRunner } from '../src/runner';
import { page } from './helpers';

// Deutsche Bahn (bahn.de) renders its own consent layer in an open shadow root
// on a fixed, unnamed host. It has no "Reject" button: "Only allow necessary
// cookies" is the reject option, and "Cookie settings" is a link without href.
// DB itself has no Turkish version; tr covers the same pattern on Turkish sites.
const LABELS = {
  en: {
    essential: 'Only allow necessary cookies', all: 'Allow all cookies', settings: 'Cookie settings',
    selected: 'Allow selected cookies', category: 'Consent to category',
    necessary: 'Necessary', analysis: 'Analysis and statistics', marketing: 'Marketing',
  },
  de: {
    essential: 'Nur erforderliche Cookies zulassen', all: 'Alle Cookies zulassen', settings: 'Zu den Cookie-Einstellungen',
    selected: 'Ausgewählte Cookies zulassen', category: 'Zustimmung zur Kategorie',
    necessary: 'Erforderlich', analysis: 'Analyse und Statistik', marketing: 'Marketing',
  },
  tr: {
    essential: 'Yalnızca gerekli çerezlere izin ver', all: 'Tüm çerezlere izin ver', settings: 'Çerez ayarlarına git',
    selected: 'Seçili çerezlere izin ver', category: 'Kategoriye onay ver:',
    necessary: 'Gerekli', analysis: 'Analiz ve istatistik', marketing: 'Pazarlama',
  },
};

type Labels = typeof LABELS.en;

function dbLayer(document: Document, labels: Labels, { essentialButton = true, optionalChecked = false } = {}) {
  const host = document.createElement('div');
  host.setAttribute('style', 'position: fixed; top: 0; left: 0; width: 100%; height: 100%; z-index: 2001');
  document.body.append(host);
  const root = host.attachShadow({ mode: 'open' });
  const checked = optionalChecked ? ' checked' : '';
  root.innerHTML = `<div class="consent-layer" role="dialog">
    <div id="intro">
      <h2>This website uses cookies</h2>
      <p>We use cookies for statistics and advertising. See our <a href="https://www.bahn.de/privacy">privacy policy</a>.</p>
      <a id="settings" class="link js-show-cookie-settings">${labels.settings}</a>
      ${essentialButton ? `<button id="essential" class="js-accept-essential-cookies">${labels.essential}</button>` : ''}
      <button id="all" class="js-accept-all-cookies">${labels.all}</button>
    </div>
    <div id="details" hidden>
      <div><input type="checkbox" id="necessary" checked disabled><label for="necessary">${labels.category} ${labels.necessary}</label></div>
      <div><input type="checkbox" id="analysis"${checked}><label for="analysis">${labels.category} ${labels.analysis}</label></div>
      <div><input type="checkbox" id="marketing"${checked}><label for="marketing">${labels.category} ${labels.marketing}</label></div>
      <button id="selected" class="js-accept-selected-cookies">${labels.selected}</button>
      <button id="all-details" class="js-accept-all-cookies">${labels.all}</button>
    </div>
  </div>`;
  const byId = (id: string) => root.getElementById(id) as HTMLInputElement;
  root.getElementById('settings')!.addEventListener('click', () => {
    byId('intro').hidden = true;
    byId('details').hidden = false;
  });
  const clicks: string[] = [];
  for (const id of ['essential', 'all', 'selected', 'all-details']) {
    root.getElementById(id)?.addEventListener('click', () => { clicks.push(id); host.remove(); });
  }
  return { byId, clicks };
}

for (const [language, labels] of Object.entries(LABELS)) {
  test(`DB-style layer (${language}): "${labels.essential}" counts as reject`, () => {
    const dom = page('');
    try {
      const document = dom.window.document;
      const { clicks } = dbLayer(document, labels);
      assert.deepEqual(findRejectButtons(document).map(labelOf), [labels.essential]);
      const runner = createRunner(document);
      runner.setEnabled(true);
      assert.equal(runner.scan(), true);
      assert.deepEqual(clicks, ['essential']);
      assert.equal(runner.scan(), false);
    } finally { dom.window.close(); }
  });

  test(`DB-style layer (${language}): without that button, settings turn optional cookies off and save`, () => {
    const dom = page('');
    try {
      const document = dom.window.document;
      const { byId, clicks } = dbLayer(document, labels, { essentialButton: false, optionalChecked: true });
      assert.deepEqual(findManageButtons(document).map(labelOf), [labels.settings]);
      const runner = createRunner(document);
      runner.setEnabled(true);
      for (let i = 0; i < 4; i++) assert.equal(runner.scan(), true);
      assert.deepEqual(clicks, ['selected']);
      assert.equal(byId('necessary').checked, true);
      assert.equal(byId('analysis').checked, false);
      assert.equal(byId('marketing').checked, false);
    } finally { dom.window.close(); }
  });
}

test('a link without href is clickable, but a link to another page never is', () => {
  const dom = page(`<div class="cookie-banner" role="dialog"><p>We use cookies.</p>
    <a id="away" href="https://example.test/only-necessary">Only allow necessary cookies</a>
    <a id="script">Only allow necessary cookies</a></div>`);
  try {
    assert.deepEqual(findRejectButtons(dom.window.document).map(button => button.id), ['script']);
  } finally { dom.window.close(); }
});

test('a link without href outside a cookie banner is ignored', () => {
  const dom = page('<div><p>Team invitations</p><a id="script">Reject all</a></div>');
  try {
    assert.deepEqual(findRejectButtons(dom.window.document), []);
  } finally { dom.window.close(); }
});
