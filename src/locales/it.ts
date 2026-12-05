import type { Locale } from './types';

// "Rifiuta e abbonati" (reject and subscribe) leads to a paid plan on many news
// sites. It must never be added here.
export const it: Locale = {
  reject: [
    'Rifiuta tutti', 'Rifiuta tutto', 'Rifiuta tutti i cookie', 'Rifiuta i cookie', 'Rifiuta cookie',
    'Rifiuta i cookie opzionali', 'Rifiuta i cookie non necessari', 'Rifiuta i cookie non essenziali',
    'Continua senza accettare', 'Solo cookie necessari', 'Solo i cookie necessari', 'Solo cookie tecnici',
    'Solo cookie essenziali', 'Usa solo i cookie necessari',
    'Accetta solo i cookie necessari', 'Accetta solo cookie necessari', 'Accetta solo i necessari',
    'Accetta solo i cookie tecnici', 'Consenti solo i cookie necessari', 'Consenti solo i cookie tecnici',
  ],
  platformReject: ['Rifiuta', 'Nega', 'Non accetto'],
  manage: [
    'Gestisci opzioni', 'Gestisci le opzioni', 'Gestisci preferenze', 'Gestisci le preferenze', 'Gestisci cookie',
    'Gestisci i cookie', 'Preferenze', 'Preferenze cookie', 'Impostazioni cookie', 'Impostazioni dei cookie',
    'Vai alle impostazioni dei cookie', 'Configura i cookie', 'Personalizza',
  ],
  platformManage: ['Visualizza preferenze', 'Visualizza le preferenze', 'Scopri di più e personalizza', 'Impostazioni o rifiuta'],
  moreOptions: ['Più opzioni', 'Altre opzioni'],
  save: [
    'Salva preferenze', 'Salva le preferenze', 'Salva le mie preferenze', 'Salva impostazioni', 'Salva selezione',
    'Salva ed esci', 'Conferma le mie scelte', 'Conferma scelte', 'Conferma le scelte', 'Conferma selezione',
    'Conferma preferenze', 'Accetta selezionati', 'Accetta i cookie selezionati', 'Consenti selezione',
    'Salva e continua',
  ],
  dismiss: ['Più tardi', 'Non ora', 'No grazie', 'No, grazie', 'Rifiuta notifiche', 'Blocca notifiche'],

  cookie: /\bcookie\w*\b/,
  notification: /\bnotific/,
  permission: /consenti|permett|autorizz|iscriv/,

  optOut: /\bopporsi|\bopposizione|\bnon (vendere|condividere|consentire)/,
  nonEssential: /\bnon\W(sono )?(strettamente )?(necessari|essenzial|obbligatori|indispensabil|tecnic)/,
  necessary: /\b(necessari|essenzial|obbligatori|indispensabil|cookie tecnici)/,
  optional: /pubblicit|marketing|analitic|analisi|statistic|prestazion|performance|personalizz|funzional|preferenz|social media|profilazione|legittimo interesse|interesse legittimo|geolocal|targeting|facoltativ|opzional|esperienza|misurazione/,
};
