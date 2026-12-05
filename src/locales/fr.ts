import type { Locale } from './types';

export const fr: Locale = {
  reject: [
    'Tout refuser', 'Refuser tout', 'Refuser tous les cookies', 'Refuser les cookies',
    'Tout rejeter', 'Rejeter tout', 'Rejeter tous les cookies', 'Rejeter les cookies',
    'Refuser les cookies optionnels', 'Refuser les cookies facultatifs', 'Refuser les cookies non essentiels',
    'Refuser les cookies non nécessaires', 'Continuer sans accepter',
    'Uniquement les cookies nécessaires', 'Cookies nécessaires uniquement',
    'Uniquement les cookies essentiels', 'Cookies essentiels uniquement',
    'Accepter uniquement les cookies nécessaires', 'Autoriser uniquement les cookies nécessaires',
    'Accepter uniquement les cookies essentiels', 'N\'accepter que les cookies nécessaires',
  ],
  platformReject: ['Refuser', 'Rejeter', 'Je refuse'],
  manage: [
    'Paramètres des cookies', 'Paramétrer les cookies', 'Paramétrer', 'Configurer les cookies',
    'Gérer les cookies', 'Gérer les options', 'Gérer mes choix', 'Gérer les préférences', 'Gérer mes préférences',
    'Personnaliser', 'Personnaliser mes choix', 'Personnaliser les cookies', 'Personnaliser mes préférences cookies',
    'Préférences', 'Voir les réglages concernant les cookies',
  ],
  platformManage: ['Voir les préférences', 'En savoir plus et personnaliser', 'Paramétrer ou refuser'],
  moreOptions: ["Plus d'options"],
  save: [
    'Enregistrer mes choix', 'Enregistrer les choix', 'Enregistrer mes préférences', 'Enregistrer les préférences',
    'Enregistrer et fermer', 'Enregistrer et quitter', 'Confirmer mes choix', 'Confirmer les choix',
    'Confirmer la sélection', 'Valider mes choix', 'Autoriser la sélection', 'Autoriser la sélection de cookies',
    'Enregistrer et continuer',
  ],
  dismiss: ['Plus tard', 'Pas maintenant', 'Non merci', 'Non, merci', 'Refuser les notifications', 'Bloquer les notifications'],

  cookie: /\bcookie\w*\b/,
  notification: /notifications?/,
  permission: /autoris|abonn|permettre/,

  optOut: /\b(s')?oppos(er|ition)|\bne pas\b/,
  nonEssential: /\b(non|pas)\W(strictement )?(necessaire|essentiel|obligatoire|indispensable)/,
  necessary: /\b(necessaire|essentiel|obligatoire|indispensable)/,
  optional: /publicit|marketing|analytique|analyse|audience|statistique|performance|personnalis|fonctionnel|preference|reseaux sociaux|interet legitime|geolocalisation|ciblage|facultati|optionnel|fonctionnalite|experience|mesure/,
};
