import type { Locale } from './types';

export const nl: Locale = {
  reject: [
    'Alles weigeren', 'Weiger alles', 'Alle cookies weigeren', 'Weiger alle cookies', 'Cookies weigeren', 'Weiger cookies',
    'Alles afwijzen', 'Alle cookies afwijzen', 'Cookies afwijzen',
    'Optionele cookies weigeren', 'Niet-noodzakelijke cookies weigeren', 'Niet-essentiële cookies weigeren',
    'Doorgaan zonder accepteren', 'Doorgaan zonder te accepteren',
    'Alleen noodzakelijk', 'Alleen noodzakelijke cookies', 'Alleen essentiële cookies', 'Alleen functionele cookies',
    'Alleen noodzakelijke cookies gebruiken', 'Alleen noodzakelijke cookies toestaan',
    'Alleen noodzakelijke cookies accepteren', 'Alleen functionele cookies toestaan',
    'Alleen functionele cookies accepteren',
  ],
  platformReject: ['Weigeren', 'Afwijzen', 'Niet accepteren'],
  manage: [
    'Opties beheren', 'Voorkeuren beheren', 'Instellingen beheren', 'Cookies beheren', 'Cookie-instellingen',
    'Cookie instellingen', 'Cookievoorkeuren', 'Naar de cookie-instellingen', 'Voorkeuren', 'Instellingen',
    'Voorkeuren aanpassen', 'Aanpassen',
  ],
  platformManage: ['Bekijk voorkeuren', 'Meer informatie en aanpassen', 'Instellingen of weigeren'],
  moreOptions: ['Meer opties'],
  save: [
    'Voorkeuren opslaan', 'Mijn voorkeuren opslaan', 'Instellingen opslaan', 'Selectie opslaan', 'Keuzes opslaan',
    'Mijn keuze opslaan', 'Mijn keuzes opslaan', 'Opslaan en afsluiten', 'Mijn keuzes bevestigen',
    'Keuze bevestigen', 'Keuzes bevestigen', 'Selectie bevestigen', 'Selectie toestaan',
    'Geselecteerde cookies toestaan',
    'Opslaan en doorgaan',
  ],
  dismiss: ['Later', 'Niet nu', 'Nee bedankt', 'Nee, bedankt', 'Meldingen weigeren', 'Meldingen blokkeren'],

  cookie: /\bcookie\w*\b/,
  notification: /\b(push)?melding|notificatie/,
  permission: /toestaan|toestemming|abonne|inschrijv/,

  optOut: /\bbezwaar|\bniet (verkopen|delen|toestaan)/,
  nonEssential: /\bniet\W(strikt )?(noodzakelijk|essentie|verplicht)/,
  necessary: /\b(noodzakelijk|essentie|verplicht)/,
  optional: /adverten|reclame|marketing|analytisch|analyse|statistiek|prestatie|personalis|functione|voorkeur|sociale media|gerechtvaardigd belang|locatie|targeting|optione|functionaliteit|ervaring|meting/,
};
