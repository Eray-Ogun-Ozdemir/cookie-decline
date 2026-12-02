import { shadowRootsIn } from './dom';
import type { Runner } from './runner';

/** Attribute changes that can reveal, hide, enable, or relabel a consent control. */
export const OBSERVED_ATTRIBUTES = [
  'class', 'id', 'style', 'hidden', 'disabled', 'aria-hidden', 'aria-disabled',
  'aria-label', 'aria-checked', 'checked', 'role', 'open', 'inert',
];

export const SCAN_DELAY_MS = 200;

const OBSERVE_OPTIONS: MutationObserverInit = {
  childList: true,
  subtree: true,
  characterData: true,
  attributes: true,
  attributeFilter: OBSERVED_ATTRIBUTES,
};

export type PageWatcherOptions = {
  /**
   * Checked before every scheduled and delayed scan. Returning false stops the
   * watcher for good and calls `onDead`, e.g. after the extension is reloaded.
   */
  isAlive?: () => boolean;
  onDead?: () => void;
};

export type PageWatcher = {
  /** Enable the runner, observe the page, and scan soon. Safe to call again. */
  start(): void;
  /** Disable the runner and cancel observation and any pending scan. */
  stop(): void;
  readonly active: boolean;
};

/**
 * Watches a page for changes and runs the consent rules shortly after each
 * burst of mutations. Open shadow roots are observed too, as soon as a scan
 * discovers them. Hidden tabs are not scanned; they are rescanned when they
 * become visible or are restored from the back/forward cache.
 */
export function createPageWatcher(document: Document, runner: Runner, options: PageWatcherOptions = {}): PageWatcher {
  const { isAlive = () => true, onDead } = options;
  const view = document.defaultView;
  let active = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let observedRoots = new WeakSet<ShadowRoot>();

  function die() {
    stop();
    onDead?.();
  }

  function schedule() {
    if (!active || timer !== undefined) return;
    if (!isAlive()) { die(); return; }
    timer = setTimeout(() => {
      timer = undefined;
      if (!active) return;
      if (!isAlive()) { die(); return; }
      if (document.visibilityState === 'hidden') return;
      observeShadowRoots();
      if (runner.scan()) schedule();
    }, SCAN_DELAY_MS);
  }

  // Use the page's own constructor so the watcher also works for a document
  // that is not the script's global one (tests, same-origin frames).
  const Observer = view?.MutationObserver ?? MutationObserver;
  const observer = new Observer(schedule);
  // A shadow root's contents are invisible to an observer on the document, so
  // each newly found root gets its own observation. Inserting a host is a
  // document mutation, so a scan always follows and picks up the new root.
  function observeShadowRoots() {
    for (const root of shadowRootsIn(document)) {
      if (observedRoots.has(root)) continue;
      observedRoots.add(root);
      observer.observe(root, OBSERVE_OPTIONS);
    }
  }

  const onVisibilityChange = () => { if (document.visibilityState === 'visible') schedule(); };

  function stop() {
    active = false;
    runner.setEnabled(false);
    observer.disconnect();
    observedRoots = new WeakSet();
    clearTimeout(timer);
    timer = undefined;
    document.removeEventListener('visibilitychange', onVisibilityChange);
    view?.removeEventListener('pageshow', schedule);
  }

  function start() {
    stop();
    active = true;
    runner.setEnabled(true);
    observer.observe(document.documentElement, OBSERVE_OPTIONS);
    observeShadowRoots();
    document.addEventListener('visibilitychange', onVisibilityChange);
    view?.addEventListener('pageshow', schedule);
    schedule();
  }

  return {
    start,
    stop,
    get active() { return active; },
  };
}
