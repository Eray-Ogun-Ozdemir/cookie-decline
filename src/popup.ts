import { fillCount, localize, t } from './i18n';
import { DEFAULT_SETTINGS, GET_SITE, readPausedSites, type SiteReply } from './site';
import { readCount, tabKey, TOTAL_KEY } from './stats';

const toggle = document.querySelector<HTMLInputElement>('#enabled')!;
const status = document.querySelector<HTMLElement>('#status')!;
const description = document.querySelector<HTMLElement>('#state-description')!;
const siteToggle = document.querySelector<HTMLInputElement>('#site-enabled')!;
const siteLabel = document.querySelector<HTMLElement>('#site-name')!;
const siteStatus = document.querySelector<HTMLElement>('#site-status')!;
const error = document.querySelector<HTMLElement>('#error')!;
const pageStat = document.querySelector<HTMLElement>('#page-stat')!;
const totalStat = document.querySelector<HTMLElement>('#total-stat')!;

localize(document);
const numbers = new Intl.NumberFormat(document.documentElement.lang);

document.querySelector<HTMLElement>('#version')!.textContent = `v${chrome.runtime.getManifest().version}`;

let enabled = true;
let pausedSites: string[] = [];
/** The site in the current tab, or undefined when the extension is not running there. */
let site: string | undefined;
let tabId: number | undefined;
let declinedHere = 0;
let declinedTotal = 0;
let ready = false;
let saving = false;

function render() {
  const sitePaused = site !== undefined && pausedSites.includes(site);
  toggle.checked = enabled;
  toggle.disabled = !ready || saving;
  status.textContent = t(enabled ? 'statusOn' : 'statusPaused');
  description.textContent = t(enabled ? 'descriptionOn' : 'descriptionOff');
  document.body.dataset.enabled = String(enabled);

  siteLabel.textContent = site ?? t('thisPage');
  siteLabel.title = site ?? '';
  siteToggle.checked = site !== undefined && enabled && !sitePaused;
  siteToggle.disabled = !ready || saving || !enabled || site === undefined;
  siteStatus.textContent = t(site === undefined ? 'siteNotRunning'
    : !enabled ? 'sitePausedAll'
      : sitePaused ? 'sitePausedHere' : 'siteOn');

  fillCount(pageStat, 'declinedOnPage', site === undefined ? '–' : numbers.format(declinedHere), 'page-count');
  fillCount(totalStat, 'declinedTotal', numbers.format(declinedTotal), 'total-count');
}

/** Ask the page's content script, so the extension needs no permission to read tabs. */
async function findSite(): Promise<string | undefined> {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab?.id === undefined) return undefined;
    tabId = tab.id;
    const reply: SiteReply | undefined = await chrome.tabs.sendMessage(tab.id, GET_SITE, { frameId: 0 });
    return reply?.site || undefined;
  } catch {
    // No content script: a Chrome page, or a page opened before the extension was loaded.
    return undefined;
  }
}

async function initialize() {
  try {
    const [settings, currentSite] = await Promise.all([chrome.storage.local.get(DEFAULT_SETTINGS), findSite()]);
    enabled = settings.enabled !== false;
    pausedSites = readPausedSites(settings.pausedSites);
    site = currentSite;
    const [here, total] = await Promise.all([
      tabId === undefined ? {} as Record<string, unknown> : chrome.storage.session.get(tabKey(tabId)),
      chrome.storage.local.get(TOTAL_KEY),
    ]);
    if (tabId !== undefined) declinedHere = readCount(here[tabKey(tabId)]);
    declinedTotal = readCount(total[TOTAL_KEY]);
    ready = true;
    render();
  } catch {
    error.textContent = t('readError');
  }
}

async function save(write: () => Promise<void>) {
  saving = true;
  error.textContent = '';
  toggle.disabled = true;
  siteToggle.disabled = true;
  try {
    await write();
  } catch {
    error.textContent = t('saveError');
  } finally {
    saving = false;
    // Also puts a switch back when saving failed.
    render();
  }
}

toggle.addEventListener('change', () => {
  const value = toggle.checked;
  void save(async () => {
    await chrome.storage.local.set({ enabled: value });
    enabled = value;
  });
});

siteToggle.addEventListener('change', () => {
  const current = site;
  if (current === undefined) return;
  const pause = !siteToggle.checked;
  void save(async () => {
    // Read again, so a change made in another window is not lost.
    const stored = readPausedSites((await chrome.storage.local.get(DEFAULT_SETTINGS)).pausedSites);
    const others = stored.filter(name => name !== current);
    const next = pause ? [...others, current] : others;
    await chrome.storage.local.set({ pausedSites: next });
    pausedSites = next;
  });
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'session') {
    if (tabId !== undefined && Object.hasOwn(changes, tabKey(tabId))) declinedHere = readCount(changes[tabKey(tabId)].newValue);
    if (ready) render();
    return;
  }
  if (area !== 'local') return;
  if (Object.hasOwn(changes, TOTAL_KEY)) declinedTotal = readCount(changes[TOTAL_KEY].newValue);
  if (Object.hasOwn(changes, 'enabled')) enabled = changes.enabled.newValue !== false;
  if (Object.hasOwn(changes, 'pausedSites')) pausedSites = readPausedSites(changes.pausedSites.newValue);
  if (ready) render();
});

void initialize();
