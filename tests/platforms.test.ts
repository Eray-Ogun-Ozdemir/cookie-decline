import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRunner } from '../src/runner';
import { page } from './helpers';

/** Run the extension on the markup and return the ids it clicked. `behave` adds the site's own behavior. */
function clicked(markup: string, behave: (byId: (id: string) => HTMLElement) => void = () => {}) {
  const dom = page(markup);
  try {
    const { document } = dom.window;
    const ids: string[] = [];
    document.addEventListener('click', event => ids.push((event.target as HTMLElement).id), true);
    behave(id => document.getElementById(id)!);
    const runner = createRunner(document);
    runner.setEnabled(true);
    for (let i = 0; i < 12; i++) runner.scan();
    return ids;
  } finally { dom.window.close(); }
}

// Markup reduced from the live sites named in each entry, checked in December 2026.
// The texts leave out the word "cookie", so only the platform's markup counts.
const PLATFORMS: Record<string, (label: string, attributes?: string) => string> = {
  // independent.co.uk, sky.com. This is the content of Sourcepoint's own frame.
  sourcepoint: label => `<div class="message-container"><div id="notice" class="message type-bottom"><div class="message-row">
    <button id="sp-accept" class="message-button sp_choice_type_11" aria-label="I accept">I accept</button>
    <button id="sp-reject" class="message-button sp_choice_type_13" aria-label="${label}">${label}</button></div></div></div>`,
  // poste.it, ibm.com, samsung.com
  trustArc: label => `<div id="consent_blackbar"><div id="truste-consent-track"><div id="truste-consent-buttons">
    <button id="truste-consent-button">Accept all</button><button id="truste-consent-required">${label}</button></div></div></div>`,
  // cookieyes.com
  cookieYes: label => `<div class="cky-consent-container"><div class="cky-notice">
    <button class="cky-btn cky-btn-accept" id="cky-accept">Accept all</button>
    <button class="cky-btn cky-btn-reject" id="cky-reject">${label}</button></div></div>`,
  // complianz.io, really-simple-plugins.com
  complianz: label => `<div id="cmplz-cookiebanner-container"><div class="cmplz-cookiebanner"><div class="cmplz-buttons">
    <button class="cmplz-btn cmplz-accept" id="cmplz-accept">Accept</button>
    <button class="cmplz-btn cmplz-deny" id="cmplz-deny">${label}</button></div></div></div>`,
  // raidboxes.io. The overlay switches pointer events off and the dialog back on.
  iubenda: label => `<div id="iubenda-cs-banner" style="pointer-events: none"><div class="iubenda-cs-container" style="pointer-events: auto">
    <button class="iubenda-cs-accept-btn" id="iub-accept" style="pointer-events: auto">Accept</button>
    <button class="iubenda-cs-reject-btn" id="iub-reject" style="pointer-events: auto">${label}</button></div></div>`,
  // didomi.io. The buttons are links to "javascript:void(0);".
  hubSpot: label => `<div id="hs-eu-cookie-confirmation" style="position: fixed"><div id="hs-eu-cookie-confirmation-inner">
    <a id="hs-eu-close-button" href="javascript:void(0);" role="button">×</a>
    <div id="hs-en-cookie-confirmation-buttons-area"><div class="hs-eu-cookie-confirmation-button-group">
    <a id="hs-eu-confirmation-button" href="javascript:void(0);" role="button">Accept</a>
    <a id="hs-eu-decline-button" href="javascript:void(0);" role="button">${label}</a></div></div></div></div>`,
};
const REJECT_ID: Record<string, string> = {
  sourcepoint: 'sp-reject', trustArc: 'truste-consent-required', cookieYes: 'cky-reject', complianz: 'cmplz-deny', iubenda: 'iub-reject',
  hubSpot: 'hs-eu-decline-button',
};

for (const [name, markup] of Object.entries(PLATFORMS)) {
  test(`${name}: clicks the platform's reject button, also with a short label`, () => {
    for (const label of ['Reject all', 'Essential cookies only', 'Deny', 'Ablehnen', 'Reddet', 'Refuser', 'Rechazar', 'Non accetto', 'Weigeren', 'Odrzuć']) {
      assert.deepEqual(clicked(markup(label)), [REJECT_ID[name]], label);
    }
  });

  test(`${name}: leaves a reject button alone when it also means something else`, () => {
    for (const label of ['Reject all and subscribe', 'Rifiuta e abbonati', 'Refuser et s\'abonner', 'Ablehnen und abonnieren', 'Reddet ve abone ol', 'OK', '']) {
      assert.deepEqual(clicked(markup(label)), [], label);
    }
  });
}

test('short reject labels mean nothing on other buttons', () => {
  for (const label of ['Deny', 'Reject', 'Ablehnen', 'Reddet']) {
    assert.deepEqual(clicked(`<div role="dialog"><p>We use cookies.</p><button id="x">${label}</button></div>`), [], label);
    assert.deepEqual(clicked(`<div class="cmplz-cookiebanner"><button id="x">${label}</button></div>`), [], label);
    assert.deepEqual(clicked(`<main><button id="x" class="cmplz-deny">${label}</button></main>`), [], label);
  }
});

test('borlabs: accepts only essential cookies', () => {
  for (const label of ['Accept only essential cookies', 'Nur essenzielle Cookies akzeptieren', 'Yalnızca temel çerezleri kabul et']) {
    assert.deepEqual(clicked(`<div id="BorlabsCookieBox"><div role="alertdialog"><button id="all">Accept all</button>
      <button id="essential">${label}</button></div></div>`), ['essential'], label);
  }
});

test('sourcepoint: opens the settings only when the button promises rejecting', () => {
  const notice = (label: string) => `<div class="message-container"><div id="notice" class="message"><p>We use cookies.</p>
    <button id="accept" class="sp_choice_type_11">Accept</button><button id="subscribe" class="sp_choice_type_9">Subscribe now</button>
    <button id="settings" class="sp_choice_type_12">${label}</button></div></div>`;
  // rtl.de
  for (const label of ['Einstellungen oder ablehnen', 'Settings or reject', 'Ayarlar veya reddet']) {
    assert.deepEqual(clicked(notice(label)), ['settings'], label);
  }
  // heise.de, autobild.de, spiegel.de: "accept or subscribe", with no way to reject all inside.
  for (const label of ['Einstellungen', 'Preferences', 'Cookie settings', 'More options', 'Tercihler']) {
    assert.deepEqual(clicked(notice(label)), [], label);
  }
});

test('sourcepoint: rejects in the settings frame', () => {
  assert.deepEqual(clicked(`<div id="privacy-manager" class="message-container"><div class="message">
    <button id="save" class="sp_choice_type_SAVE_AND_EXIT">Auswahl speichern</button>
    <button id="reject" class="sp_choice_type_REJECT_ALL">Alle ablehnen</button>
    <button id="accept" class="sp_choice_type_ACCEPT_ALL">Alle akzeptieren</button></div></div>`), ['reject']);
});

test('cookieYes: without a reject button, switches everything off in the settings', () => {
  const ids = clicked(`<div class="cky-consent-container"><button class="cky-btn-customize" id="customize">Customise</button>
      <button id="accept">Accept All</button></div>
    <div class="cky-modal" id="modal" hidden><div role="dialog">
      <input type="checkbox" role="switch" id="functional" aria-label="Enable Functional" checked>
      <input type="checkbox" role="switch" id="analytics" aria-label="Enable Analytics">
      <button id="save">Save My Preferences</button></div></div>`,
  byId => {
    byId('customize').addEventListener('click', () => { byId('modal').hidden = false; });
    byId('save').addEventListener('click', () => { byId('modal').hidden = true; });
  });
  assert.deepEqual(ids, ['customize', 'functional', 'save']);
});

test('iubenda: saves after rejecting everything in the settings', () => {
  const settings = {
    en: ['Learn more and customize', 'Reject all', ['Necessary', 'Functionality', 'Experience', 'Measurement', 'Marketing'], 'Save and continue'],
    de: ['Mehr erfahren und anpassen', 'Alle ablehnen', ['Erforderlich', 'Funktionalität', 'Nutzererfahrung', 'Erfolgsmessung', 'Marketing'], 'Speichern und weitersurfen'],
    tr: ['Daha fazla bilgi edin ve özelleştir', 'Tümünü reddet', ['Gerekli', 'İşlevsellik', 'Deneyim', 'Ölçüm', 'Pazarlama'], 'Kaydet ve devam et'],
  } as const;
  for (const [language, [customize, reject, purposes, save]] of Object.entries(settings)) {
    const ids = clicked(`<div id="iubenda-cs-banner"><button class="iubenda-cs-customize-btn" id="customize">${customize}</button></div>
      <div id="iubenda-iframe" hidden><div role="alertdialog"><button id="reject">${reject}</button>
        ${purposes.map((name, i) => `<label><input type="checkbox" ${i ? '' : 'checked disabled'}>${name}</label>`).join('')}
        <button id="save">${save}</button></div></div>`,
    byId => {
      byId('customize').addEventListener('click', () => { byId('iubenda-iframe').hidden = false; });
      byId('save').addEventListener('click', () => { byId('iubenda-iframe').hidden = true; });
    });
    assert.deepEqual(ids, ['customize', 'reject', 'save'], language);
  }
});

test('does not open the settings of a banner it has just declined', () => {
  // poste.it: the banner stays on the page for a moment while it closes.
  assert.deepEqual(clicked(`<div id="truste-consent-track" role="dialog"><p>Usiamo i cookie.</p>
    <a id="settings">Gestisci preferenze</a><button id="truste-consent-required2">Non accetto</button></div>`), ['truste-consent-required2']);
});

test('opens the settings when a declined banner is reused with new buttons', () => {
  const ids = clicked(`<div id="banner" role="dialog"><p>We use cookies.</p><button id="reject">Reject all</button></div>`, byId => {
    byId('reject').addEventListener('click', () => { byId('banner').innerHTML = '<p>We use cookies.</p><button id="manage">Cookie settings</button>'; });
  });
  assert.deepEqual(ids, ['reject', 'manage']);
});

test('does not open the settings from a footer link', () => {
  // samsung.com and poste.it show these on every page, long after the choice was made.
  for (const label of ['Cookie Preferences', 'Çerez tercihleri', 'Cookie-Einstellungen', 'Preferenze Cookie']) {
    assert.deepEqual(clicked(`<div id="teconsent"><button id="link">${label}</button></div>`), [], label);
    assert.deepEqual(clicked(`<footer><ul class="wrap-cookie-link"><li>© 2026</li><li id="teconsent"><a id="link">${label}</a></li></ul></footer>`), [], label);
  }
  // The same button in a real banner still works, also from inside its button row.
  assert.deepEqual(clicked(`<div class="cookie-banner"><p>We use cookies.</p>
    <div class="cookie-buttons"><button id="link">Cookie settings</button></div></div>`), ['link']);
});

test('a button that cannot be clicked stays unavailable', () => {
  assert.deepEqual(clicked(`<div role="dialog" style="pointer-events: none"><p>We use cookies.</p><button id="reject">Reject all</button></div>`), []);
});

// zara.com, checked in December 2026. OneTrust's reject button carries a label of
// Zara's own. The settings button's accessible name has a suffix and is not used.
const zara = (reject: string, settings: string, accept: string) => `<div id="onetrust-consent-sdk"><div id="onetrust-banner-sdk" role="dialog" aria-label="Datenschutz">
  <div>Wir verwenden eigene Cookies und Cookies von Drittanbietern.</div>
  <button id="onetrust-pc-btn-handler" aria-label="${settings}, Öffnet das Einstellungscenter-Dialogfeld">${settings}</button>
  <button id="onetrust-reject-all-handler">${reject}</button>
  <button id="onetrust-accept-btn-handler">${accept}</button></div></div>`;

for (const [site, reject, settings, accept] of [
  ['de', 'OPTIONALE COOKIES DEAKTIVIEREN', 'COOKIE-EINSTELLUNGEN', 'ALLE COOKIE AKZEPTIEREN'],
  ['es', 'RECHAZAR OPCIONALES', 'CONFIGURACIÓN DE COOKIES', 'ACEPTAR TODAS LAS COOKIES'],
  ['tr', 'İSTEĞE BAĞLI ÇEREZLERİ REDDET', 'TANIMLAMA BİLGİSİ AYARLARI', 'TÜM ÇEREZLERİ KABUL ET'],
  ['uk', 'REJECT OPTIONAL COOKIES', 'COOKIE SETTINGS', 'ACCEPT ALL COOKIES'],
  ['fr', 'REFUSER LES COOKIES FACULTATIFS', 'PARAMÈTRES DES COOKIES', 'ACCEPTER TOUS LES COOKIES'],
  ['it', 'RIFIUTA I COOKIE OPZIONALI', 'IMPOSTAZIONI COOKIE', 'ACCETTA TUTTI I COOKIE'],
  ['pl', 'ODRZUĆ OPCJONALNE PLIKI COOKIE', 'USTAWIENIA PLIKÓW COOKIE', 'AKCEPTUJ WSZYSTKIE PLIKI COOKIE'],
]) {
  test(`Zara (${site}): isteğe bağlı çerezleri reddeder, kabul etmez`, () => {
    assert.deepEqual(clicked(zara(reject, settings, accept)), ['onetrust-reject-all-handler']);
  });
}

test('hubSpot: the page handles the click, then the empty javascript: address is not opened', () => {
  const dom = page(PLATFORMS.hubSpot('Decline'));
  try {
    const { document } = dom.window;
    const seen: { handled: boolean; event?: Event } = { handled: false };
    document.getElementById('hs-eu-decline-button')!.addEventListener('click', () => { seen.handled = true; });
    dom.window.addEventListener('click', event => { seen.event = event; });
    const runner = createRunner(document);
    runner.setEnabled(true);
    assert.equal(runner.scan(), true);
    assert.equal(seen.handled, true);
    // Chrome would otherwise try to open "javascript:void(0);" and log a policy error.
    assert.equal(seen.event?.defaultPrevented, true);
  } finally { dom.window.close(); }
});

test('ordinary buttons and # links keep their default action', () => {
  for (const markup of [
    '<div class="cookie-banner"><p>Cookies</p><button id="x">Reject all</button></div>',
    '<div class="cookie-banner"><p>Cookies</p><a id="x" href="#">Reject all</a></div>',
  ]) {
    const dom = page(markup);
    try {
      let event: Event | undefined;
      dom.window.addEventListener('click', clicked => { event = clicked; });
      const runner = createRunner(dom.window.document);
      runner.setEnabled(true);
      assert.equal(runner.scan(), true);
      assert.equal(event?.defaultPrevented, false, markup);
    } finally { dom.window.close(); }
  }
});
