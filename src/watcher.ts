import { shadowRootsIn, withShadowRootCache } from './dom';
import type { Runner } from './runner';

/** Attribute changes that can reveal, hide, enable, or relabel a consent control. */
export const OBSERVED_ATTRIBUTES = [
  'class', 'id', 'style', 'hidden', 'disabled', 'aria-hidden', 'aria-disabled',
  'aria-label', 'aria-checked', 'checked', 'role', 'open', 'inert',
];

/** Wait after a burst of mutations before scanning. */
export const SCAN_DELAY_MS = 200;
/** Longest wait between scans on a page that keeps changing without consent UI. */
export const MAX_SCAN_DELAY_MS = 2000;
/** Scans that find nothing before the delay starts doubling. */
export const FAST_IDLE_SCANS = 3;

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
 *
 * Animated pages (carousels, ads) change class and style attributes all the
 * time. After a few scans that find nothing, the delay doubles up to
 * MAX_SCAN_DELAY_MS. Added nodes, a click, or the page becoming visible again
 * bring it back to SCAN_DELAY_MS, since consent UI usually arrives that way.
 */
export function createPageWatcher(document: Document, runner: Runner, options: PageWatcherOptions = {}): PageWatcher {
  const { isAlive = () => true, onDead } = options;
  const view = document.defaultView;
  let active = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let due = 0;
  let idleScans = 0;
  let observedRoots = new WeakSet<ShadowRoot>();

  function die() {
    stop();
    onDead?.();
  }

  function scanDelay() {
    const slower = idleScans - FAST_IDLE_SCANS;
    return slower <= 0 ? SCAN_DELAY_MS : Math.min(SCAN_DELAY_MS * 2 ** slower, MAX_SCAN_DELAY_MS);
  }

  /** Scan after the current delay, or sooner than an already pending scan. */
  function schedule() {
    if (!active) return;
    if (!isAlive()) { die(); return; }
    const wait = scanDelay();
    if (timer !== undefined) {
      if (Date.now() + wait >= due) return;
      clearTimeout(timer);
    }
    due = Date.now() + wait;
    timer = setTimeout(run, wait);
  }

  function hurry() {
    idleScans = 0;
    schedule();
  }

  function run() {
    timer = undefined;
    if (!active) return;
    if (!isAlive()) { die(); return; }
    if (document.visibilityState === 'hidden') return;
    const acted = withShadowRootCache(() => {
      observeShadowRoots();
      return runner.scan();
    });
    if (acted) hurry();
    else idleScans++;
  }

  // Use the page's own constructor so the watcher also works for a document
  // that is not the script's global one (tests, same-origin frames).
  const Observer = view?.MutationObserver ?? MutationObserver;
  const observer = new Observer(records => {
    if (records.some(record => record.addedNodes.length > 0)) hurry();
    else schedule();
  });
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

  const onVisibilityChange = () => { if (document.visibilityState === 'visible') hurry(); };

  function stop() {
    active = false;
    runner.setEnabled(false);
    observer.disconnect();
    observedRoots = new WeakSet();
    clearTimeout(timer);
    timer = undefined;
    document.removeEventListener('visibilitychange', onVisibilityChange);
    view?.removeEventListener('pageshow', hurry);
  }

  function start() {
    stop();
    active = true;
    runner.setEnabled(true);
    observer.observe(document.documentElement, OBSERVE_OPTIONS);
    observeShadowRoots();
    document.addEventListener('visibilitychange', onVisibilityChange);
    view?.addEventListener('pageshow', hurry);
    hurry();
  }

  return {
    start,
    stop,
    get active() { return active; },
  };
}
