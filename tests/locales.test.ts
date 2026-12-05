import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { test } from 'node:test';
import { LABELS, LOCALES, PATTERNS } from '../src/locales';
import type { Locale } from '../src/locales/types';
import { normalize } from '../src/text';

const LABEL_KEYS = ['reject', 'platformReject', 'manage', 'platformManage', 'moreOptions', 'save', 'dismiss'] as const;
const PATTERN_KEYS = ['cookie', 'notification', 'permission', 'optOut', 'nonEssential', 'necessary', 'optional'] as const;

test('every locale file is registered', () => {
  const files = readdirSync(new URL('../src/locales/', import.meta.url))
    .map(file => file.replace(/\.ts$/, '')).filter(name => name !== 'index' && name !== 'types');
  assert.deepEqual(Object.keys(LOCALES).sort(), files.sort());
});

test('a label has only one meaning across all languages', () => {
  const meanings = new Map<string, string>();
  for (const key of LABEL_KEYS) {
    for (const label of LABELS[key]) {
      assert.equal(meanings.get(label), undefined, `"${label}" is both ${meanings.get(label)} and ${key}`);
      meanings.set(label, key);
    }
  }
});

for (const [language, locale] of Object.entries(LOCALES) as [string, Locale][]) {
  test(`${language}: labels are filled in, unique, and active`, () => {
    for (const key of LABEL_KEYS) {
      const labels = locale[key].map(normalize);
      assert.ok(labels.length > 0, `${key} is empty`);
      assert.equal(new Set(labels).size, labels.length, `${key} has duplicates`);
      for (const label of labels) assert.ok(label && LABELS[key].has(label), `${key}: "${label}"`);
    }
  });

  test(`${language}: patterns are written for normalized text`, () => {
    for (const key of PATTERN_KEYS) {
      const { source, flags } = locale[key];
      assert.equal(flags, '', `${key} must not have flags`);
      // Escapes such as \b and \w are fine; accents and capitals can never match.
      const text = source.replace(/\\[a-zA-Z]/g, '');
      assert.equal(text, text.toLowerCase().normalize('NFD').replace(/\p{M}|ı/gu, ''), `${key}: ${source}`);
      // An empty alternative would match every text on every page.
      assert.equal(locale[key].test(''), false, `${key} matches empty text`);
      assert.equal(PATTERNS[key].test(''), false);
    }
  });
}
