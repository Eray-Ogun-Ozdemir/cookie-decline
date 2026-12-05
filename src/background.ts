import { createStats, onStatsMessage } from './stats';

// Listeners are added at the top level so Chrome wakes this worker for them.
const stats = createStats(chrome);

void chrome.action.setBadgeBackgroundColor({ color: '#285b41' }).catch(() => undefined);

chrome.runtime.onMessage.addListener((message, sender) => {
  onStatsMessage(stats, message, sender);
});

// Status is reported without the `tabs` permission. A new page starts at zero.
chrome.tabs.onUpdated.addListener((tabId, change) => {
  if (change.status === 'loading') void stats.reset(tabId).catch(() => undefined);
});

chrome.tabs.onRemoved.addListener(tabId => {
  void stats.closed(tabId).catch(() => undefined);
});
