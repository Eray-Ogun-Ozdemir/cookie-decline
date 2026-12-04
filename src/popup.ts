import { DEFAULT_SETTINGS, GET_SITE, readPausedSites, type SiteReply } from './site';

const toggle = document.querySelector<HTMLInputElement>('#enabled')!;
const status = document.querySelector<HTMLElement>('#status')!;
const description = document.querySelector<HTMLElement>('#state-description')!;
const siteToggle = document.querySelector<HTMLInputElement>('#site-enabled')!;
const siteLabel = document.querySelector<HTMLElement>('#site-name')!;
const siteStatus = document.querySelector<HTMLElement>('#site-status')!;
const error = document.querySelector<HTMLElement>('#error')!;

document.querySelector<HTMLElement>('#version')!.textContent = `v${chrome.runtime.getManifest().version}`;

const SAVE_ERROR = 'Unable to save your preference. Please try again.';

let enabled = true;
let pausedSites: string[] = [];
/** The site in the current tab, or undefined when the extension is not running there. */
let site: string | undefined;
let ready = false;
let saving = false;

function render() {
  const sitePaused = site !== undefined && pausedSites.includes(site);
  toggle.checked = enabled;
  toggle.disabled = !ready || saving;
  status.textContent = enabled ? 'Auto-decline on' : 'Paused';
  description.textContent = enabled
    ? 'Recognized optional consent is declined and notification prompts are dismissed.'
    : 'Automatic consent handling is paused on all sites.';
  document.body.dataset.enabled = String(enabled);

  siteLabel.textContent = site ?? 'This page';
  siteLabel.title = site ?? '';
  siteToggle.checked = site !== undefined && enabled && !sitePaused;
  siteToggle.disabled = !ready || saving || !enabled || site === undefined;
  siteStatus.textContent = site === undefined ? 'Not running here. Try reloading the page.'
    : !enabled ? 'Paused on all sites'
      : sitePaused ? 'Paused on this site' : 'On for this site';
}

/** Ask the page's content script, so the extension needs no permission to read tabs. */
async function findSite(): Promise<string | undefined> {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab?.id === undefined) return undefined;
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
    ready = true;
    render();
  } catch {
    error.textContent = 'Unable to read your preferences. Try reopening the extension popup.';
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
    error.textContent = SAVE_ERROR;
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
  if (area !== 'local') return;
  if (Object.hasOwn(changes, 'enabled')) enabled = changes.enabled.newValue !== false;
  if (Object.hasOwn(changes, 'pausedSites')) pausedSites = readPausedSites(changes.pausedSites.newValue);
  if (ready) render();
});

void initialize();
