import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findNotificationDismissButtons } from '../src/notifications';
import { nextPreferenceAction } from '../src/preferences';
import { isRejectLabel } from '../src/rules';
import { createRunner } from '../src/runner';
import { banner, page } from './helpers';

// The first reject label and the manage and save labels are the ones bahn.de
// uses. Most of the others were seen on popular sites in each country.
const LANGUAGES = {
  fr: {
    text: 'Nous utilisons des cookies.',
    reject: ['Autoriser uniquement les cookies nécessaires', 'Tout refuser', 'Continuer sans accepter', 'Continuer sans accepter ➔'],
    never: ['Tout accepter', 'Accepter les cookies', 'Autoriser tous les cookies', 'Refuser', "Refuser et s'abonner", 'Politique relative aux cookies'],
    manage: 'Voir les réglages concernant les cookies', save: 'Autoriser la sélection de cookies', accept: 'Tout accepter',
    necessary: ['Cookies strictement nécessaires', 'Cookies essentiels'],
    optional: ['Publicité et marketing', "Mesure d'audience", 'Cookies non nécessaires', 'Cookies de performance', 'Intérêt légitime'],
    optOut: 'Ne pas vendre mes données publicitaires',
    notification: 'Autorisez les notifications pour ne rien manquer.', dismiss: 'Plus tard', allow: 'Autoriser',
  },
  es: {
    text: 'Utilizamos cookies.',
    reject: ['Permitir solo cookies esenciales', 'Rechazar todas', 'Permitir solo cookies técnicas', 'Rechazar cookies opcionales'],
    never: ['Aceptar todas las cookies', 'Aceptar', 'Permitir todas las cookies', 'Rechazar', 'Rechazar y suscribirse', 'Política de cookies'],
    manage: 'Ir a la configuración de las cookies', save: 'Permitir las cookies seleccionadas', accept: 'Aceptar todas las cookies',
    necessary: ['Cookies estrictamente necesarias', 'Cookies técnicas'],
    optional: ['Publicidad', 'Análisis y estadística', 'Cookies no necesarias', 'Cookies de rendimiento', 'Interés legítimo'],
    optOut: 'No vender mis datos de marketing',
    notification: 'Permitir notificaciones de ofertas.', dismiss: 'Ahora no', allow: 'Permitir',
  },
  it: {
    text: 'Utilizziamo i cookie.',
    reject: ['Accetta solo i cookie necessari', 'Rifiuta tutti', 'Consenti solo i cookie tecnici', 'Continua senza accettare'],
    never: ['Accetta tutti i cookie', 'Accetta e continua', 'Rifiuta', 'Rifiuta e abbonati', 'RIFIUTA E ABBONATI', 'Cookie policy'],
    manage: 'Vai alle impostazioni dei cookie', save: 'Accetta i cookie selezionati', accept: 'Accetta tutti i cookie',
    necessary: ['Cookie strettamente necessari', 'Cookie tecnici'],
    optional: ['Pubblicità', 'Analisi e statistiche', 'Cookie non necessari', 'Cookie di profilazione', 'Legittimo interesse'],
    optOut: 'Non condividere i miei dati di marketing',
    notification: 'Consenti le notifiche per le ultime offerte.', dismiss: 'Non ora', allow: 'Consenti',
  },
  nl: {
    text: 'Wij gebruiken cookies.',
    reject: ['Alleen functionele cookies toestaan', 'Alles weigeren', 'Alleen noodzakelijke cookies', 'Doorgaan zonder te accepteren'],
    never: ['Alle cookies toestaan', 'Akkoord', 'Accepteren', 'Weigeren', 'Weigeren en abonneren', 'Cookiestatement'],
    manage: 'Naar de cookie-instellingen', save: 'Geselecteerde cookies toestaan', accept: 'Alle cookies toestaan',
    necessary: ['Strikt noodzakelijke cookies', 'Essentiële cookies'],
    optional: ['Advertenties', 'Analyse en statistieken', 'Niet-noodzakelijke cookies', 'Functionele cookies', 'Gerechtvaardigd belang'],
    optOut: 'Mijn marketinggegevens niet verkopen',
    notification: 'Meldingen toestaan voor het laatste nieuws?', dismiss: 'Niet nu', allow: 'Toestaan',
  },
  pl: {
    text: 'Używamy plików cookie.',
    reject: ['Zgadzam się tylko na niezbędne cookie', 'Odrzuć wszystkie', 'Zaakceptuj niezbędne', 'Tylko niezbędne pliki cookie'],
    never: ['Zgoda na wszystkie', 'Akceptuję wszystkie', 'Zaakceptuj zgody', 'Przejdź do serwisu', 'Odrzuć', 'Odrzuć i subskrybuj'],
    manage: 'Przejdź do ustawień cookie', save: 'Zgadzam się na wybrane cookie', accept: 'Akceptuję wszystkie',
    necessary: ['Niezbędne pliki cookie', 'Ściśle niezbędne'],
    optional: ['Reklama', 'Analiza i statystyka', 'Inne niż niezbędne', 'Wydajność', 'Pliki cookie mediów społecznościowych', 'Uzasadniony interes'],
    optOut: 'Nie sprzedawaj moich danych marketingowych',
    notification: 'Zezwól na powiadomienia o nowościach.', dismiss: 'Nie teraz', allow: 'Zezwól',
  },
};

for (const [language, l] of Object.entries(LANGUAGES)) {
  const clicked = (markup: string) => {
    const dom = page(markup);
    try {
      const ids: string[] = [];
      dom.window.document.addEventListener('click', event => ids.push((event.target as HTMLElement).id));
      const runner = createRunner(dom.window.document);
      runner.setEnabled(true);
      for (let i = 0; i < 12; i++) runner.scan();
      return ids;
    } finally { dom.window.close(); }
  };
  const dialog = (body: string) => `<div role="dialog"><p>${l.text}</p>${body}</div>`;

  test(`${language}: clicks reject options in a consent interface only`, () => {
    for (const label of l.reject) {
      assert.deepEqual(clicked(banner(label)), ['reject'], label);
      assert.deepEqual(clicked(dialog(`<button id="reject">${label}</button>`)), ['reject'], label);
      assert.deepEqual(clicked(`<main><p>Invitations</p><button id="reject">${label}</button></main>`), [], label);
    }
  });

  test(`${language}: never clicks accept, subscribe, or ambiguous buttons`, () => {
    for (const label of l.never) {
      assert.equal(isRejectLabel(label), false, label);
      assert.deepEqual(clicked(dialog(`<button id="other">${label}</button>`)), [], label);
    }
  });

  test(`${language}: settings flow switches optional categories off and keeps necessary ones`, () => {
    const dom = page(`<div role="dialog"><p>${l.text}</p><button id="manage">${l.manage}</button><button id="accept">${l.accept}</button>
      <section id="options" hidden>
        ${[...l.necessary, ...l.optional].map((name, i) => `<label><input type="checkbox" id="c${i}" checked>${name}</label>`).join('')}
        <button id="save">${l.save}</button></section></div>`);
    try {
      const document = dom.window.document;
      const ids: string[] = [];
      for (const button of document.querySelectorAll('button')) button.addEventListener('click', () => ids.push(button.id));
      document.getElementById('manage')!.addEventListener('click', () => { document.getElementById('options')!.hidden = false; });
      const runner = createRunner(document);
      runner.setEnabled(true);
      for (let i = 0; i < 15; i++) runner.scan();
      assert.deepEqual(ids, ['manage', 'save']);
      [...l.necessary, ...l.optional].forEach((name, i) => {
        assert.equal((document.getElementById(`c${i}`) as HTMLInputElement).checked, i < l.necessary.length, name);
      });
    } finally { dom.window.close(); }
  });

  test(`${language}: stops at opt-out switches`, () => {
    const dom = page(`<div id="scope" role="dialog"><label><input type="checkbox" checked>${l.optOut}</label><button>${l.save}</button></div>`);
    try { assert.equal(nextPreferenceAction(dom.window.document.getElementById('scope')!), null); } finally { dom.window.close(); }
  });

  test(`${language}: dismisses notification prompts without allowing them`, () => {
    const dom = page(`<div role="dialog"><p>${l.notification}</p><button id="allow">${l.allow}</button><button id="later">${l.dismiss}</button></div>
      <div role="dialog"><p>Newsletter</p><button id="unrelated">${l.dismiss}</button></div>`);
    try {
      assert.deepEqual(findNotificationDismissButtons(dom.window.document).map(button => button.id), ['later']);
    } finally { dom.window.close(); }
  });
}
