import type messages from '../public/_locales/en/messages.json';

/** A key in public/_locales/en/messages.json. Every language has the same keys. */
export type MessageKey = keyof typeof messages;

/** The popup text in Chrome's language, or English when there is no translation. */
export function t(key: MessageKey, substitution?: string): string {
  return chrome.i18n.getMessage(key, substitution);
}

/**
 * Fills elements marked with data-i18n (text) and data-i18n-aria-label. The
 * English text in the HTML stays if a message is missing.
 */
export function localize(document: Document) {
  for (const element of document.querySelectorAll<HTMLElement>('[data-i18n]')) {
    const text = t(element.dataset.i18n as MessageKey);
    if (text) element.textContent = text;
  }
  for (const element of document.querySelectorAll<HTMLElement>('[data-i18n-aria-label]')) {
    const text = t(element.dataset.i18nAriaLabel as MessageKey);
    if (text) element.setAttribute('aria-label', text);
  }
  document.documentElement.lang = t('htmlLang') || 'en';
}

const MARK = '{count}';

/** Writes a message with a bold number, e.g. "<strong>3</strong> declined on this page". */
export function fillCount(target: HTMLElement, key: MessageKey, count: string, id: string) {
  const [before, after = ''] = t(key, MARK).split(MARK);
  const strong = target.ownerDocument.createElement('strong');
  strong.id = id;
  strong.textContent = count;
  target.replaceChildren(before, strong, after);
}
