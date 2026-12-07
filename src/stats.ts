/** Sent by a content script after it declines a prompt. */
export const DECLINED = 'declined';

/** All-time count in chrome.storage.local. */
export const TOTAL_KEY = 'declinedTotal';

/** Count for the page open in a tab, in chrome.storage.session. It is cleared when the tab loads a new page. */
export function tabKey(tabId: number): string {
  return `tab-${tabId}`;
}

/** Stored counts can be missing or malformed; treat anything unexpected as zero. */
export function readCount(value: unknown): number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0 ? value : 0;
}

export function badgeText(count: number): string {
  if (count <= 0) return '';
  return count > 99 ? '99+' : String(count);
}

type StatsApi = {
  storage: { local: chrome.storage.StorageArea; session: chrome.storage.StorageArea };
  action: { setBadgeText(details: { tabId: number; text: string }): Promise<void> };
};

/**
 * Keeps the counts and the toolbar badge. Runs in the service worker, which
 * Chrome can stop at any time, so every count lives in storage. Updates run
 * one at a time so declines reported together are all counted.
 */
export function createStats(api: StatsApi) {
  let queue: Promise<unknown> = Promise.resolve();

  function serial(task: () => Promise<void>): Promise<void> {
    const run = queue.then(task, task);
    queue = run.catch(() => undefined);
    return run;
  }

  return {
    /** A prompt was declined in this tab. */
    declined(tabId: number): Promise<void> {
      return serial(async () => {
        const key = tabKey(tabId);
        const [page, total] = await Promise.all([api.storage.session.get(key), api.storage.local.get(TOTAL_KEY)]);
        const count = readCount(page[key]) + 1;
        await Promise.all([
          api.storage.session.set({ [key]: count }),
          api.storage.local.set({ [TOTAL_KEY]: readCount(total[TOTAL_KEY]) + 1 }),
        ]);
        await api.action.setBadgeText({ tabId, text: badgeText(count) });
      });
    },
    /** The tab started loading a new page. */
    reset(tabId: number): Promise<void> {
      return serial(async () => {
        await api.storage.session.remove(tabKey(tabId));
        await api.action.setBadgeText({ tabId, text: '' });
      });
    },
    /** The tab was closed. Its badge is gone with it. */
    closed(tabId: number): Promise<void> {
      return serial(() => api.storage.session.remove(tabKey(tabId)));
    },
  };
}

export type Stats = ReturnType<typeof createStats>;

/** Counts a decline reported by a content script. Other messages are ignored. */
export function onStatsMessage(stats: Stats, message: unknown, sender: chrome.runtime.MessageSender): void {
  const tabId = sender.tab?.id;
  if (message !== DECLINED || tabId === undefined || tabId < 0) return;
  void stats.declined(tabId).catch(() => undefined);
}
