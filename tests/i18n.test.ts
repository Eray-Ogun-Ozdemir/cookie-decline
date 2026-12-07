import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

type Message = { message: string; description?: string; placeholders?: Record<string, { content: string }> };
type Messages = Record<string, Message>;

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const LANGUAGES = readdirSync(new URL('../public/_locales/', import.meta.url));
const messages = Object.fromEntries(LANGUAGES.map(lang => [lang, JSON.parse(read(`public/_locales/${lang}/messages.json`)) as Messages]));
const english = messages.en;

test('popup, eklentinin tanıdığı 8 dilin hepsine çevrilir', () => {
  const consentLanguages = readdirSync(new URL('../src/locales/', import.meta.url))
    .filter(file => /^[a-z]{2}\.ts$/.test(file)).map(file => file.slice(0, 2));
  assert.deepEqual([...LANGUAGES].sort(), consentLanguages.sort());
});

test('her dilde aynı anahtarlar ve boş olmayan metinler var', () => {
  for (const [lang, entries] of Object.entries(messages)) {
    assert.deepEqual(Object.keys(entries).sort(), Object.keys(english).sort(), lang);
    for (const [key, entry] of Object.entries(entries)) assert.ok(entry.message.trim(), `${lang}.${key}`);
  }
});

test('sayı yer tutucusu her dilde tam bir kez geçer ve tanımlıdır', () => {
  for (const [lang, entries] of Object.entries(messages)) {
    for (const [key, entry] of Object.entries(entries)) {
      const uses = entry.message.match(/\$[A-Z_]+\$/g) ?? [];
      const expected = (english[key].message.match(/\$[A-Z_]+\$/g) ?? []).length;
      assert.equal(uses.length, expected, `${lang}.${key}`);
      for (const name of uses) {
        assert.equal(entry.placeholders?.[name.slice(1, -1).toLowerCase()]?.content, '$1', `${lang}.${key}`);
      }
    }
  }
});

test('htmlLang klasör adıyla aynı', () => {
  for (const [lang, entries] of Object.entries(messages)) assert.equal(entries.htmlLang.message, lang);
});

test('eklenti açıklaması Chrome Web Store sınırı olan 132 karakteri aşmaz', () => {
  for (const [lang, entries] of Object.entries(messages)) {
    assert.ok(entries.extensionDescription.message.length <= 132, lang);
  }
});

test('manifest ve popup yalnızca var olan anahtarları kullanır', () => {
  const manifest = read('public/manifest.json');
  assert.equal(JSON.parse(manifest).default_locale, 'en');
  const used = [
    ...[...manifest.matchAll(/__MSG_(\w+)__/g)].map(match => match[1]),
    ...[...read('public/popup.html').matchAll(/data-i18n(?:-aria-label)?="(\w+)"/g)].map(match => match[1]),
    ...[...read('src/popup.ts').matchAll(/'(\w+)'/g)].map(match => match[1]).filter(word => Object.hasOwn(english, word)),
  ];
  assert.ok(used.length > 20);
  for (const key of used) assert.ok(Object.hasOwn(english, key), key);
});

test('İngilizce dışındaki her metin gerçekten çevrilmiş', () => {
  // Proper nouns or codes that may stay the same can be listed here.
  const same = new Set<string>();
  for (const lang of LANGUAGES.filter(lang => lang !== 'en')) {
    for (const [key, entry] of Object.entries(messages[lang])) {
      if (key === 'htmlLang' || same.has(key)) continue;
      assert.notEqual(entry.message, english[key].message, `${lang}.${key}`);
    }
  }
});
