import { normalize } from '../text';
import { de } from './de';
import { en } from './en';
import { es } from './es';
import { fr } from './fr';
import { it } from './it';
import { nl } from './nl';
import { pl } from './pl';
import { tr } from './tr';
import type { Locale } from './types';

/** Every supported language. Add a new locale file here to enable it. */
export const LOCALES: Record<string, Locale> = { en, de, tr, fr, es, it, nl, pl };

type Keys<T> = { [K in keyof Locale]: Locale[K] extends T ? K : never }[keyof Locale];

// A page may mix languages, so every language is always active.
function labels(key: Keys<string[]>): ReadonlySet<string> {
  return new Set(Object.values(LOCALES).flatMap(locale => locale[key].map(normalize)));
}

function pattern(key: Keys<RegExp>): RegExp {
  return new RegExp(Object.values(LOCALES).map(locale => `(?:${locale[key].source})`).join('|'));
}

/** Normalized button labels of all languages. */
export const LABELS = {
  reject: labels('reject'),
  platformReject: labels('platformReject'),
  manage: labels('manage'),
  platformManage: labels('platformManage'),
  moreOptions: labels('moreOptions'),
  save: labels('save'),
  dismiss: labels('dismiss'),
};

/** Patterns of all languages, for normalized text. */
export const PATTERNS = {
  cookie: pattern('cookie'),
  notification: pattern('notification'),
  permission: pattern('permission'),
  optOut: pattern('optOut'),
  nonEssential: pattern('nonEssential'),
  necessary: pattern('necessary'),
  optional: pattern('optional'),
};
