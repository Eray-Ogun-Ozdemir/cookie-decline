import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, mkdir, readdir, readFile, realpath, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const demo = await readFile(new URL('../demo/index.html', import.meta.url));
const icon = await readFile(new URL('../public/icons/icon-128.png', import.meta.url));
const pathToExtension = await realpath(new URL('../dist', import.meta.url));
// Unpacked extensions without a manifest key derive their ID from their absolute path.
const extensionId = createHash('sha256').update(pathToExtension).digest('hex').slice(0, 32)
  .replace(/[0-9a-f]/g, digit => String.fromCharCode(97 + parseInt(digit, 16)));
const profile = await mkdtemp(join(tmpdir(), 'cookie-decline-test-'));
const output = fileURLToPath(new URL('../.test-output/', import.meta.url));
await mkdir(output, { recursive: true });
const errors = [];

async function serve() {
  const server = createServer((request, response) => {
    if (request.url === '/icon.png') {
      response.writeHead(200, { 'Content-Type': 'image/png' });
      response.end(icon);
      return;
    }
    response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    response.end(request.url === '/notification' ? `<!doctype html><html lang="tr"><body>
      <div id="notification-dlg" class="notification-wrapper"><p>Haberler için bildirimlere izin ver</p>
      <div id="btn-later" onclick="document.body.dataset.choice='dismissed'">Daha Sonra</div>
      <div id="btn-allow" onclick="document.body.dataset.choice='allowed'">İzin Ver</div></div>
      </body></html>` : demo);
  });
  await new Promise((resolve, reject) => {
    server.on('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  return { server, url: `http://127.0.0.1:${server.address().port}` };
}

/** Add a frame and wait until it has loaded, so its buttons already work when clicked. */
async function addFrame(page, id, url) {
  await page.evaluate(({ id, url }) => new Promise(resolve => {
    const frame = document.createElement('iframe');
    frame.src = url;
    frame.id = id;
    frame.style.cssText = 'width:700px;height:600px';
    frame.addEventListener('load', resolve, { once: true });
    document.body.append(frame);
  }), { id, url });
  return page.frameLocator(`#${id}`);
}

/** Counts kept by the service worker: per tab (with its badge) and in total. */
async function declineCounts(context) {
  const worker = context.serviceWorkers()[0] ?? await context.waitForEvent('serviceworker');
  return worker.evaluate(async () => {
    const tabs = {};
    for (const [key, count] of Object.entries(await chrome.storage.session.get(null))) {
      const tabId = Number(key.replace('tab-', ''));
      tabs[tabId] = { count, badge: await chrome.action.getBadgeText({ tabId }) };
    }
    const { declinedTotal } = await chrome.storage.local.get('declinedTotal');
    return { tabs: Object.values(tabs), total: declinedTotal };
  });
}

/** The worker counts after the click, so wait for it briefly. */
async function expectCounts(context, expected) {
  let actual;
  for (let i = 0; i < 20; i++) {
    actual = await declineCounts(context);
    if (JSON.stringify(actual) === JSON.stringify(expected)) return;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  assert.deepEqual(actual, expected);
}

/** Opens the popup in Chrome set to another language, checks its text, and that it still fits. */
async function checkPopupLanguage(language) {
  const messages = JSON.parse(await readFile(new URL(`../public/_locales/${language}/messages.json`, import.meta.url), 'utf8'));
  const languageProfile = await mkdtemp(join(tmpdir(), `cookie-decline-${language}-`));
  const localized = await chromium.launchPersistentContext(languageProfile, {
    channel: 'chromium',
    headless: true,
    locale: language,
    args: [`--lang=${language}`, `--disable-extensions-except=${pathToExtension}`, `--load-extension=${pathToExtension}`],
  });
  try {
    const popup = await localized.newPage();
    popup.on('pageerror', error => errors.push(error.message));
    await popup.setViewportSize({ width: 360, height: 600 });
    await popup.goto(`chrome-extension://${extensionId}/popup.html`);
    await popup.waitForFunction(() => !document.querySelector('#enabled').disabled);
    // The language whose messages Chrome picked for the extension.
    const shown = await popup.evaluate(() => chrome.i18n.getMessage('htmlLang'));
    if (shown !== language) {
      console.log(`SKIP: Chromium ignored --lang=${language} and used ${shown} (macOS does this). CI checks it on Linux.`);
      return;
    }
    assert.equal(await popup.evaluate(() => document.documentElement.lang), language);
    assert.equal(await popup.locator('h1').innerText(), `${messages.headline1.message}\n${messages.headline2.message}`);
    assert.equal(await popup.locator('#status').textContent(), messages.statusOn.message);
    assert.equal(await popup.locator('#site-name').textContent(), messages.thisPage.message);
    assert.equal(await popup.locator('#enabled').getAttribute('aria-label'), messages.enabledSwitchLabel.message);
    assert.equal(await popup.locator('#total-stat').textContent(), messages.declinedTotal.message.replace('$COUNT$', '0'));
    const extension = await popup.evaluate(() => chrome.runtime.getManifest().description);
    assert.equal(await popup.evaluate(() => chrome.i18n.getMessage('extensionDescription')), messages.extensionDescription.message);
    assert.ok(extension.length > 0);
    await popup.locator('.brand-mark').evaluate(image => image.decode());
    await popup.locator('body').screenshot({ path: join(output, `popup-${language}.png`) });
    assert.ok(await popup.evaluate(() => document.documentElement.scrollHeight) <= 600, `${language} popup exceeds Chrome's 600px limit`);
    // No line of text may run past the popup's right edge.
    const overflowing = await popup.evaluate(() => [...document.querySelectorAll('main *')]
      .filter(element => element.getBoundingClientRect().right > document.documentElement.clientWidth)
      .map(element => element.id || element.className || element.tagName));
    assert.deepEqual(overflowing, []);
    console.log(`PASS: popup shown in ${language} and fits in 360 × 600.`);
  } finally {
    await localized.close();
    await rm(languageProfile, { recursive: true, force: true });
  }
}

const first = await serve();
const second = await serve();
let context;
try {
  context = await chromium.launchPersistentContext(profile, {
    channel: 'chromium',
    headless: true,
    // English on Linux (CI). macOS ignores --lang and uses the system language,
    // so the popup checks below read the expected text from the extension.
    locale: 'en-US',
    args: ['--lang=en-US', `--disable-extensions-except=${pathToExtension}`, `--load-extension=${pathToExtension}`],
    viewport: { width: 1200, height: 850 },
  });
  await context.tracing.start({ screenshots: true, snapshots: true });
  context.on('page', page => page.on('pageerror', error => errors.push(error.message)));
  const popup = await context.newPage();
  await popup.goto(`chrome-extension://${extensionId}/popup.html`);
  await popup.waitForFunction(() => !document.querySelector('#enabled').disabled);
  assert.equal(await popup.locator('#enabled').isChecked(), true);
  const { version } = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
  assert.equal(await popup.locator('#version').textContent(), `v${version}`);
  // The popup is open as a tab here, so the active tab is the popup itself.
  assert.equal(await popup.locator('#site-enabled').isDisabled(), true);
  const message = key => popup.evaluate(name => chrome.i18n.getMessage(name), key);
  assert.equal(await popup.locator('#site-name').textContent(), await message('thisPage'));

  const page = await context.newPage();
  await page.goto(first.url);
  for (const language of ['tr', 'en', 'de']) {
    await page.selectOption('#language', language);
    await page.click('#show');
    await page.waitForFunction(() => document.querySelector('#result').dataset.choice === 'rejected');
    assert.equal(await page.locator('#cookie-banner').isVisible(), false);
    console.log(`PASS: ${language} consent declined by the installed extension.`);
  }

  await page.click('#delayed');
  await page.waitForFunction(() => document.querySelector('#result').dataset.choice === 'rejected', undefined, { timeout: 5000 });
  assert.equal(await page.locator('#result').getAttribute('data-choice'), 'rejected');
  assert.equal(await page.locator('#cookie-banner').isVisible(), false);
  console.log('PASS: delayed cookie banner declined.');

  for (const language of ['tr', 'en', 'de']) {
    await page.selectOption('#language', language);
    await page.click('#preferences');
    await page.waitForFunction(() => document.querySelector('#result').dataset.choice === 'rejected');
    assert.equal(await page.locator('#necessary').isChecked(), true);
    for (const id of ['marketing', 'analytics', 'legitimate']) assert.equal(await page.locator(`#${id}`).isChecked(), false);
    console.log(`PASS: ${language} optional preferences disabled and saved.`);
  }
  assert.equal(await page.locator('#unrelated-result').textContent(), 'This button has not been clicked.');
  console.log('PASS: optional consent disabled; necessary cookies preserved.');

  await page.click('#stacked');
  await page.waitForFunction(() => document.querySelector('#notification-result').dataset.choice === 'dismissed'
    && document.querySelector('#result').dataset.choice === 'rejected');
  assert.equal(await page.locator('#notification-prompt').isVisible(), false);
  console.log('PASS: stacked notification and multi-step cookie prompts handled.');

  for (const language of ['tr', 'en', 'de']) {
    await page.selectOption('#language', language);
    await page.click('#shadow');
    await page.waitForFunction(() => document.querySelector('#result').dataset.choice === 'rejected');
    assert.equal(await page.locator('#usercentrics-root').count(), 0);
    console.log(`PASS: ${language} consent declined inside an open Shadow DOM banner.`);
  }

  await popup.bringToFront();
  await popup.locator('#enabled').uncheck();
  await popup.waitForFunction(() => document.body.dataset.enabled === 'false');
  await page.bringToFront();
  await page.click('#show');
  await page.waitForTimeout(450);
  assert.equal(await page.locator('#cookie-banner').isVisible(), true);
  await page.screenshot({ path: join(output, 'demo.png') });
  await popup.bringToFront();
  await popup.locator('#enabled').check();
  await popup.waitForFunction(() => document.body.dataset.enabled === 'true');
  await page.bringToFront();
  await page.waitForFunction(() => document.querySelector('#result').dataset.choice === 'rejected');
  console.log('PASS: popup switch applied to the open page.');

  // A toolbar popup sees the website as the active tab. Make the popup's tab
  // query return the tab whose content script answers; the rest is real.
  await popup.addInitScript(() => {
    const query = chrome.tabs.query.bind(chrome.tabs);
    chrome.tabs.query = async () => {
      for (const tab of await query({})) {
        const reply = await chrome.tabs.sendMessage(tab.id, 'get-site', { frameId: 0 }).catch(() => undefined);
        if (reply?.site === '127.0.0.1') return [tab];
      }
      return [];
    };
  });
  await popup.reload();
  await popup.waitForFunction(() => !document.querySelector('#site-enabled').disabled);
  assert.equal(await popup.locator('#site-name').textContent(), '127.0.0.1');
  assert.equal(await popup.locator('#site-enabled').isChecked(), true);
  {
    const { tabs, total } = await declineCounts(context);
    assert.equal(tabs.length, 1);
    assert.ok(tabs[0].count > 0);
    assert.equal(tabs[0].badge, String(tabs[0].count));
    assert.equal(total, tabs[0].count);
    assert.equal(await popup.locator('#page-count').textContent(), String(tabs[0].count));
    assert.equal(await popup.locator('#total-count').textContent(), String(total));
    console.log(`PASS: toolbar badge and popup show ${total} declined prompts.`);
  }
  await popup.bringToFront();
  await popup.setViewportSize({ width: 360, height: 600 });
  await popup.locator('.brand-mark').evaluate(image => image.decode());
  // Show a typical address instead of the test server's.
  await popup.locator('#site-name').evaluate(element => { element.textContent = 'example.com'; });
  await popup.locator('body').screenshot({ path: join(output, 'popup.png') });
  // Dark mode follows the system setting.
  await popup.emulateMedia({ colorScheme: 'dark' });
  assert.equal(await popup.evaluate(() => getComputedStyle(document.documentElement).backgroundColor), 'rgb(17, 25, 21)');
  await popup.locator('body').screenshot({ path: join(output, 'popup-dark.png') });
  assert.ok(await popup.evaluate(() => document.documentElement.scrollHeight) <= 600, 'dark popup exceeds Chrome\'s 600px limit');
  await popup.emulateMedia({ colorScheme: 'light' });
  assert.equal(await popup.evaluate(() => getComputedStyle(document.documentElement).backgroundColor), 'rgb(246, 247, 242)');
  console.log('PASS: popup follows the light and dark color scheme.');
  assert.ok(await popup.evaluate(() => document.documentElement.scrollHeight) <= 600, 'popup exceeds Chrome\'s 600px limit');

  await popup.locator('#site-enabled').uncheck();
  await popup.waitForFunction(text => document.querySelector('#site-status').textContent === text, await message('sitePausedHere'));
  await page.bringToFront();
  await page.click('#show');
  // "localhost" is a different site from 127.0.0.1, but follows the page it is framed in.
  const otherSite = second.url.replace('127.0.0.1', 'localhost');
  const pausedFrame = await addFrame(page, 'paused-frame', otherSite);
  // This frame is from another site, so it runs in its own process. On CI a mouse
  // click right after it loaded never reached it, so press the button from inside.
  await pausedFrame.locator('#show').evaluate(button => button.click());
  await pausedFrame.locator('#result[data-choice]').waitFor();
  await page.waitForTimeout(600);
  assert.equal(await page.locator('#cookie-banner').isVisible(), true);
  assert.equal(await pausedFrame.locator('#result').getAttribute('data-choice'), 'pending');
  assert.equal(await pausedFrame.locator('#cookie-banner').isVisible(), true);
  const other = await context.newPage();
  await other.goto(otherSite);
  await other.click('#show');
  await other.waitForFunction(() => document.querySelector('#result').dataset.choice === 'rejected');
  await other.close();
  console.log('PASS: one site paused, including its frames; another site still handled.');

  await popup.bringToFront();
  await popup.reload();
  await popup.waitForFunction(() => !document.querySelector('#site-enabled').disabled);
  assert.equal(await popup.locator('#site-enabled').isChecked(), false);
  await popup.locator('#site-enabled').check();
  await page.bringToFront();
  await page.waitForFunction(() => document.querySelector('#result').dataset.choice === 'rejected');
  await pausedFrame.locator('#result[data-choice="rejected"]').waitFor();
  await page.evaluate(() => document.querySelector('#paused-frame').remove());
  console.log('PASS: resumed site applied to the open page and its frame.');

  const frame = await addFrame(page, 'cross-origin-test', second.url);
  await frame.locator('#show').click();
  await frame.locator('#result[data-choice="rejected"]').waitFor();
  console.log('PASS: cookie banner declined inside a cross-origin frame.');

  await page.evaluate(url => {
    const frame = document.createElement('iframe');
    frame.src = url;
    frame.id = 'notification-frame';
    document.body.append(frame);
  }, `${second.url}/notification`);
  await page.frameLocator('#notification-frame').locator('body[data-choice="dismissed"]').waitFor();
  console.log('PASS: Netmera-style notification dismissed inside a cross-origin frame.');

  // The page's own count includes its frames. The other site's tab was closed,
  // so only the total still holds its decline.
  let before = await declineCounts(context);
  // The last dismissal may still be on its way to the worker.
  for (let i = 0; i < 20 && before.total !== before.tabs[0]?.count + 1; i++) {
    await page.waitForTimeout(100);
    before = await declineCounts(context);
  }
  assert.equal(before.tabs.length, 1);
  assert.equal(before.tabs[0].badge, String(before.tabs[0].count));
  assert.equal(before.total, before.tabs[0].count + 1);

  await page.reload();
  await page.click('#show');
  await page.waitForFunction(() => document.querySelector('#result').dataset.choice === 'rejected');
  await expectCounts(context, { tabs: [{ count: 1, badge: '1' }], total: before.total + 1 });
  assert.deepEqual(errors, []);
  console.log('PASS: a new page starts its badge at zero; the total keeps counting.');
  console.log('PASS: extension works after a page reload; no page errors.');

  // Reload the extension while keeping the website open, then trigger its old
  // observer. Old scripts must stop without touching removed storage APIs.
  await popup.bringToFront();
  await popup.evaluate(() => { setTimeout(() => chrome.runtime.reload(), 0); });
  await page.bringToFront();
  await page.waitForTimeout(700);
  await page.click('#show');
  await page.waitForTimeout(450);
  assert.equal(await page.locator('#cookie-banner').isVisible(), true);
  assert.deepEqual(errors, []);
  // In this test Chromium, runtime.reload unloads command-line-loaded extensions.
  // Check stale-script cleanup here; fresh injection is covered by the page reload above.
  console.log('PASS: stale content script stopped without errors after extension reload.');

  const popupLanguages = (await readdir(new URL('../public/_locales/', import.meta.url))).sort();
  for (const language of popupLanguages) await checkPopupLanguage(language);
  console.log('Browser checks passed. Screenshots: .test-output/popup*.png and .test-output/demo.png');
} catch (error) {
  // CI uploads .test-output, so a failure there can be inspected afterwards.
  await context?.tracing.stop({ path: join(output, 'failure-trace.zip') }).catch(() => {});
  for (const [index, page] of (context?.pages() ?? []).entries()) {
    await page.screenshot({ path: join(output, `failure-${index}.png`), timeout: 5000 }).catch(() => {});
  }
  throw error;
} finally {
  await context?.close();
  await Promise.all([new Promise(resolve => first.server.close(resolve)), new Promise(resolve => second.server.close(resolve))]);
  await rm(profile, { recursive: true, force: true });
}
