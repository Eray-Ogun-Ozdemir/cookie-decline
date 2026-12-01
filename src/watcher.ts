import type { Runner } from './runner';

/** Attribute changes that can reveal, hide, enable, or relabel a consent control. */
export const OBSERVED_ATTRIBUTES = [
  'class', 'id', 'style', 'hidden', 'disabled', 'aria-hidden', 'aria-disabled',
  'aria-label', 'aria-checked', 'checked', 'role', 'open', 'inert',
];

export const SCAN_DELAY_MS = 200;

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
 * burst of mutations. Hidden tabs are not scanned; they are rescanned when they
 * become visible or are restored from the back/forward cache.
 */
export function createPageWatcher(document: Document, runner: Runner, options: PageWatcherOptions = {}): PageWatcher {
  const { isAlive = () => true, onDead } = options;
  const view = document.defaultView;
  let active = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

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
      if (runner.scan()) schedule();
    }, SCAN_DELAY_MS);
  }

  // Use the page's own constructor so the watcher also works for a document
  // that is not the script's global one (tests, same-origin frames).
  const Observer = view?.MutationObserver ?? MutationObserver;
  const observer = new Observer(schedule);
  const onVisibilityChange = () => { if (document.visibilityState === 'visible') schedule(); };

  function stop() {
    active = false;
    runner.setEnabled(false);
    observer.disconnect();
    clearTimeout(timer);
    timer = undefined;
    document.removeEventListener('visibilitychange', onVisibilityChange);
    view?.removeEventListener('pageshow', schedule);
  }

  function start() {
    stop();
    active = true;
    runner.setEnabled(true);
    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: OBSERVED_ATTRIBUTES,
    });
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
