import type { Locale } from './types';

export const en: Locale = {
  reject: [
    'Reject all', 'Reject all cookies', 'Reject cookies', 'Decline all', 'Decline all cookies',
    'Reject optional cookies', 'Disable optional cookies', 'Reject non-essential cookies', 'Reject nonessential cookies',
    'Only necessary cookies', 'Necessary cookies only', 'Essential cookies only',
    'Use necessary cookies only', 'Continue without accepting',
    'Only allow necessary cookies', 'Allow only necessary cookies', 'Allow necessary cookies only',
    'Only allow essential cookies', 'Allow only essential cookies',
    'Reject optional', 'Required only', 'Accept only essential cookies', 'Accept essential cookies only',
  ],
  platformReject: ['Reject', 'Decline', 'Deny', 'Refuse', 'I decline', 'I do not accept'],
  manage: ['Manage options', 'Manage preferences', 'Cookie settings', 'Preferences', 'Cookie preferences'],
  platformManage: ['Customise', 'Customize', 'View preferences', 'Learn more and customise', 'Learn more and customize', 'Settings or reject'],
  moreOptions: ['More options', 'More choices'],
  save: [
    'Save preferences', 'Save my preferences', 'Save choices', 'Save my choice', 'Save my choices',
    'Confirm choices', 'Confirm my choices', 'Allow selected cookies',
    'Save & exit', 'Save and exit',
    'Save and continue',
  ],
  dismiss: ['Later', 'Not now', 'No thanks', 'Block notifications'],

  cookie: /\bcookie\w*\b/,
  notification: /notifications?/,
  permission: /permission|allow|subscribe/,

  optOut: /\bobject\b|opt.out|do not/,
  nonEssential: /\b(non|not)\W?(strictly )?(necessary|essential|required)/,
  necessary: /\b(necessary|required|essential)\b/,
  optional: /advertis|marketing|analytics|analysis|statistic|personaliz|personalis|performance|preference|functional|targeting|social media|legitimate interest|experience|measurement/,
};
