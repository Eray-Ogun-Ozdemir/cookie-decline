import type { Locale } from './types';

export const de: Locale = {
  reject: [
    'Alle ablehnen', 'Alle Cookies ablehnen', 'Cookies ablehnen',
    'Nur notwendige Cookies', 'Nur erforderliche Cookies', 'Nur essenzielle Cookies',
    'Nur notwendige Cookies verwenden', 'Ohne Zustimmung fortfahren',
    'Nur erforderliche Cookies zulassen', 'Nur notwendige Cookies zulassen',
    'Nur erforderliche Cookies erlauben', 'Nur notwendige Cookies erlauben',
    'Optionale ablehnen', 'Nur erforderliche', 'Nur essenzielle Cookies akzeptieren',
    'Optionale Cookies deaktivieren', 'Optionale Cookies ablehnen',
  ],
  platformReject: ['Ablehnen', 'Verweigern', 'Nicht akzeptieren'],
  manage: [
    'Optionen verwalten', 'Einstellungen verwalten', 'Cookie-Einstellungen', 'Zu den Cookie-Einstellungen',
    'Einstellungen',
  ],
  platformManage: ['Anpassen', 'Einstellungen ansehen', 'Einstellungen anzeigen', 'Mehr erfahren und anpassen', 'Einstellungen oder ablehnen'],
  moreOptions: ['Mehr Optionen', 'Weitere Optionen'],
  save: ['Auswahl bestätigen', 'Auswahl speichern', 'Einstellungen speichern', 'Ausgewählte Cookies zulassen', 'Speichern & beenden', 'Speichern und beenden', 'Speichern und weitersurfen', 'Speichern und fortfahren', 'Einstellungen speichern & schließen'],
  dismiss: ['Später', 'Jetzt nicht', 'Nein danke', 'Benachrichtigungen ablehnen'],

  cookie: /\bcookie\w*\b/,
  notification: /benachrichtigung/,
  permission: /zulassen|erlaub/,

  optOut: /nicht verkaufen/,
  nonEssential: /\bnicht\W((unbedingt|zwingend|technisch) )?(notwendig|erforderlich|essenziell|essentiell)/,
  necessary: /\b(notwendig\w*|erforderlich\w*)\b/,
  optional: /marketing|statistik|funktional|berechtigte|nutzererfahrung|messung/,
};
