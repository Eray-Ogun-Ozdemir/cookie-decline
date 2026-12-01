import { createRunner } from './runner';
import { createPageWatcher } from './watcher';

let disposed = false;
let initializing = true;
let updatedDuringInitialization = false;
let storageChanges: typeof chrome.storage.onChanged | undefined;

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
const watcher = createPageWatcher(document, createRunner(document), {
  isAlive: extensionIsActive,
  onDead: dispose,
});

function dispose() {
  if (disposed) return;
  disposed = true;
  watcher.stop();
  // Never look up chrome.storage during teardown: Chrome may have removed it.
  const changes = storageChanges;
  storageChanges = undefined;
  try {
    changes?.removeListener(onStorageChange);
  } catch {
    // An invalidated Chrome event cannot be detached; local work is already stopped.
  }
}

function applyEnabled(value: boolean) {
  if (disposed) return;
  if (!extensionIsActive()) { dispose(); return; }
  if (value) watcher.start();
  else watcher.stop();
}

function onStorageChange(changes: Record<string, chrome.storage.StorageChange>, area: string) {
  if (!extensionIsActive()) { dispose(); return; }
  if (area !== 'local' || !Object.hasOwn(changes, 'enabled')) return;
  if (initializing) updatedDuringInitialization = true;
  applyEnabled(changes.enabled.newValue !== false);
}

if (extensionIsActive()) {
  try {
    storageChanges = chrome.storage.onChanged;
    storageChanges.addListener(onStorageChange);

    chrome.storage.local.get({ enabled: true }).then(settings => {
      initializing = false;
      if (!updatedDuringInitialization) applyEnabled(settings.enabled !== false);
    }).catch(dispose);
  } catch {
    dispose();
  }
} else {
  dispose();
}
