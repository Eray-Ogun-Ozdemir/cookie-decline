import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pageSite, readPausedSites, siteName } from '../src/site';

const view = (location: object, top?: object) => ({ location, top: top ?? { location } }) as unknown as Window;
const blockedTop = { get location(): never { throw new Error('SecurityError'); } };

test('siteName drops only a leading "www." and keeps subdomains apart', () => {
  assert.equal(siteName('WWW.Example.com'), 'example.com');
  assert.equal(siteName('shop.example.com'), 'shop.example.com');
  assert.equal(siteName('www2.example.com'), 'www2.example.com');
});

test('readPausedSites ignores malformed values', () => {
  assert.deepEqual(readPausedSites(['a.test', 1, null, 'b.test']), ['a.test', 'b.test']);
  for (const value of [undefined, null, 'a.test', {}]) assert.deepEqual(readPausedSites(value), []);
});

test('a top-level page is its own site', () => {
  assert.equal(pageSite(view({ hostname: 'www.example.com', ancestorOrigins: [] })), 'example.com');
});

test('a nested frame belongs to the outermost page', () => {
  const location = { hostname: 'cmp.test', ancestorOrigins: ['https://middle.test', 'https://www.example.com:8443'] };
  assert.equal(pageSite(view(location, blockedTop)), 'example.com');
});

test('without ancestorOrigins a frame reads the top page, or falls back to itself', () => {
  assert.equal(pageSite(view({ hostname: 'frame.test' }, { location: { hostname: 'www.example.com' } })), 'example.com');
  assert.equal(pageSite(view({ hostname: 'frame.test' }, blockedTop)), 'frame.test');
  assert.equal(pageSite(view({ hostname: 'frame.test', ancestorOrigins: ['null'] }, blockedTop)), 'frame.test');
});
