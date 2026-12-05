import { createRunner } from './runner';
import { DEFAULT_SETTINGS, GET_SITE, pageSite, readPausedSites, type SiteReply } from './site';
import { DECLINED } from './stats';
import { createPageWatcher } from './watcher';

let disposed = false;
let storageChanges: typeof chrome.storage.onChanged | undefined;
let messages: typeof chrome.runtime.onMessage | undefined;

const site = pageSite(window);
// Undefined until known. A change that arrives before the first read wins over it.
let enabled: boolean | undefined;
let paused: boolean | undefined;

function extensionIsActive(): boolean {
  try {
    return typeof chrome !== 'undefined'
      && Boolean(chrome.runtime?.id && chrome.storage?.local && chrome.storage?.onChanged);
  } catch {
    // Accessing an API can itself throw after this script's extension is reloaded.
    return false;
  }
}

// An extension reload invalidates old content scripts; the watcher checks this
// before every scan so a stale script stops clicking.
const watcher = createPageWatcher(document, createRunner(document, { onDecline: reportDecline }), {
  isAlive: extensionIsActive,
  onDead: dispose,
});

/** Lets the service worker count the decline and update the toolbar badge. */
function reportDecline() {
  if (!extensionIsActive()) return;
  try {
    chrome.runtime.sendMessage(DECLINED).catch(() => undefined);
  } catch {
    // The extension went away between the check and the call.
  }
}

function dispose() {
  if (disposed) return;
  disposed = true;
  watcher.stop();
  // Never look up chrome.storage during teardown: Chrome may have removed it.
  const changes = storageChanges;
  const incoming = messages;
  storageChanges = undefined;
  messages = undefined;
  try {
    changes?.removeListener(onStorageChange);
    incoming?.removeListener(onMessage);
  } catch {
    // An invalidated Chrome event cannot be detached; local work is already stopped.
  }
}

function apply() {
  if (disposed || enabled === undefined || paused === undefined) return;
  if (!extensionIsActive()) { dispose(); return; }
  const active = enabled && !paused;
  if (active === watcher.active) return;
  if (active) watcher.start();
  else watcher.stop();
}

function onStorageChange(changes: Record<string, chrome.storage.StorageChange>, area: string) {
  if (!extensionIsActive()) { dispose(); return; }
  if (area !== 'local') return;
  if (Object.hasOwn(changes, 'enabled')) enabled = changes.enabled.newValue !== false;
  if (Object.hasOwn(changes, 'pausedSites')) paused = readPausedSites(changes.pausedSites.newValue).includes(site);
  apply();
}

// Lets the popup name the current site without a permission to read tabs.
function onMessage(message: unknown, _sender: chrome.runtime.MessageSender, reply: (response: SiteReply) => void) {
  if (message === GET_SITE) reply({ site });
}

if (extensionIsActive()) {
  try {
    storageChanges = chrome.storage.onChanged;
    storageChanges.addListener(onStorageChange);

    if (window === window.top) {
      messages = chrome.runtime.onMessage;
      messages.addListener(onMessage);
    }

    chrome.storage.local.get(DEFAULT_SETTINGS).then(settings => {
      enabled ??= settings.enabled !== false;
      paused ??= readPausedSites(settings.pausedSites).includes(site);
      apply();
    }).catch(dispose);
  } catch {
    dispose();
  }
} else {
  dispose();
}
