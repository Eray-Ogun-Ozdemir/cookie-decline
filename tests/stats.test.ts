import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRunner } from '../src/runner';
import { badgeText, createStats, DECLINED, onStatsMessage, readCount, tabKey, TOTAL_KEY } from '../src/stats';
import { banner, page } from './helpers';

function area(initial: Record<string, unknown> = {}) {
  const values = new Map(Object.entries(initial));
  return {
    values,
    async get(key: string) {
      // A tiny wait lets parallel updates overlap, as they can in Chrome.
      await new Promise(resolve => setTimeout(resolve, 1));
      return values.has(key) ? { [key]: values.get(key) } : {};
    },
    async set(items: Record<string, unknown>) { for (const [key, value] of Object.entries(items)) values.set(key, value); },
    async remove(key: string) { values.delete(key); },
  };
}

function fakeChrome(local: Record<string, unknown> = {}) {
  const badges = new Map<number, string>();
  const api = {
    storage: { local: area(local), session: area() },
    action: { async setBadgeText({ tabId, text }: { tabId: number; text: string }) { badges.set(tabId, text); } },
  };
  return { api, badges, stats: createStats(api as unknown as Parameters<typeof createStats>[0]) };
}

test('rozet metni boşken gizlenir, 99 üstünde kısalır', () => {
  assert.equal(badgeText(0), '');
  assert.equal(badgeText(1), '1');
  assert.equal(badgeText(99), '99');
  assert.equal(badgeText(100), '99+');
});

test('bozuk kayıtlı sayılar sıfır sayılır', () => {
  for (const value of [undefined, null, -3, 1.5, '4', Number.NaN, Infinity]) assert.equal(readCount(value), 0);
  assert.equal(readCount(7), 7);
});

test('her ret sekmenin sayısını, toplamı ve rozeti artırır', async () => {
  const { api, badges, stats } = fakeChrome({ [TOTAL_KEY]: 5 });
  await stats.declined(1);
  await stats.declined(1);
  await stats.declined(2);
  assert.equal(api.storage.session.values.get(tabKey(1)), 2);
  assert.equal(api.storage.session.values.get(tabKey(2)), 1);
  assert.equal(api.storage.local.values.get(TOTAL_KEY), 8);
  assert.equal(badges.get(1), '2');
  assert.equal(badges.get(2), '1');
});

test('aynı anda gelen bildirimlerin hiçbiri kaybolmaz', async () => {
  const { api, badges, stats } = fakeChrome();
  await Promise.all([stats.declined(1), stats.declined(1), stats.declined(1), stats.declined(4)]);
  assert.equal(api.storage.session.values.get(tabKey(1)), 3);
  assert.equal(api.storage.local.values.get(TOTAL_KEY), 4);
  assert.equal(badges.get(1), '3');
});

test('yeni sayfa sekmenin sayısını ve rozetini sıfırlar, toplamı korur', async () => {
  const { api, badges, stats } = fakeChrome();
  await stats.declined(1);
  await stats.reset(1);
  assert.equal(api.storage.session.values.has(tabKey(1)), false);
  assert.equal(badges.get(1), '');
  assert.equal(api.storage.local.values.get(TOTAL_KEY), 1);
  await stats.declined(1);
  assert.equal(badges.get(1), '1');
});

test('kapanan sekmenin sayısı silinir', async () => {
  const { api, stats } = fakeChrome();
  await stats.declined(3);
  await stats.closed(3);
  assert.equal(api.storage.session.values.has(tabKey(3)), false);
  assert.equal(api.storage.local.values.get(TOTAL_KEY), 1);
});

test('yalnızca bir sekmeden gelen ret bildirimi sayılır', async () => {
  const { api, stats } = fakeChrome();
  onStatsMessage(stats, 'get-site', { tab: { id: 1 } as chrome.tabs.Tab });
  onStatsMessage(stats, { type: DECLINED }, { tab: { id: 1 } as chrome.tabs.Tab });
  onStatsMessage(stats, DECLINED, {});
  onStatsMessage(stats, DECLINED, { tab: { id: -1 } as chrome.tabs.Tab });
  onStatsMessage(stats, DECLINED, { tab: { id: 1 } as chrome.tabs.Tab });
  await stats.closed(99);
  assert.equal(api.storage.local.values.get(TOTAL_KEY), 1);
  assert.equal(api.storage.session.values.get(tabKey(1)), 1);
});

function countDeclines(markup: string, before?: (document: Document) => void) {
  const dom = page(markup);
  before?.(dom.window.document);
  let declined = 0;
  const runner = createRunner(dom.window.document, { onDecline: () => declined++ });
  runner.setEnabled(true);
  let clicks = 0;
  while (runner.scan()) clicks++;
  dom.window.close();
  return { declined, clicks };
}

test('banner reddi bir kez sayılır', () => {
  assert.deepEqual(countDeclines(banner()), { declined: 1, clicks: 1 });
});

test('ayarlarda seçenekleri kapatıp kaydetmek tek ret sayılır', () => {
  const markup = `<div class="cookie-consent" id="consent" role="dialog">
    <p>Çerez tercihleri</p>
    <div id="intro"><button id="manage">Seçenekleri yönetin</button><button>İzin ver</button></div>
    <section id="options" hidden>
      <label>Reklam ve pazarlama <input type="checkbox" checked></label>
      <label>Analitik çerezler <input type="checkbox" checked></label>
      <button id="save">Seçimleri onayla</button>
    </section></div>`;
  const result = countDeclines(markup, document => {
    document.getElementById('manage')!.addEventListener('click', () => {
      document.getElementById('intro')!.hidden = true;
      document.getElementById('options')!.hidden = false;
    });
    document.getElementById('save')!.addEventListener('click', () => { document.getElementById('consent')!.hidden = true; });
  });
  // Open settings, switch two options off, save.
  assert.deepEqual(result, { declined: 1, clicks: 4 });
});

test('bildirim isteğini ertelemek bir kez sayılır', () => {
  const markup = `<div id="notification-dlg" class="notification-wrapper"><p>Haberler için bildirimlere izin ver</p>
    <div id="btn-later">Daha Sonra</div><div id="btn-allow">İzin Ver</div></div>`;
  assert.deepEqual(countDeclines(markup), { declined: 1, clicks: 1 });
});
