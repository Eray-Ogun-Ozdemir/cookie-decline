import { byIdInTree, closestDeep, parentOf, queryAllDeep } from './dom';
import { LABELS, PATTERNS } from './locales';
import { PLATFORM_CONTAINERS, PLATFORM_REJECT } from './platforms';
import { normalize } from './text';

// Links without an href are script-driven controls (DB's "Cookie settings").
export const ACTIONABLE = 'button, a, [role="button"], input[type="button"], input[type="submit"]';

export function isRejectLabel(label: string): boolean {
  return LABELS.reject.has(normalize(label));
}

/** A clear reject label, or a short one such as "Deny" on a platform's own reject button. */
function isRejectButton(element: HTMLElement): boolean {
  const label = labelOf(element);
  return isRejectLabel(label) || (element.matches(PLATFORM_REJECT) && LABELS.platformReject.has(normalize(label)));
}

export function labelOf(element: HTMLElement): string {
  const ariaLabel = element.getAttribute('aria-label');
  if (ariaLabel !== null) return ariaLabel;
  const labelledBy = element.getAttribute('aria-labelledby');
  if (labelledBy) {
    return labelledBy.split(/\s+/).map(id => byIdInTree(element, id)?.textContent ?? '').join(' ');
  }
  if (element.tagName === 'INPUT') return (element as HTMLInputElement).value;
  return element.innerText || element.textContent || '';
}

export function isVisible(element: HTMLElement): boolean {
  const view = element.ownerDocument.defaultView;
  if (!view || !element.isConnected || !element.getClientRects().length) return false;
  // Inherited, so the element's own value is final. Overlays (iubenda) often switch
  // it off for themselves and back on for the dialog inside.
  if (view.getComputedStyle(element).pointerEvents === 'none') return false;
  // Walk through shadow hosts too: a hidden host hides its whole shadow tree.
  for (let current = element as Element | null; current; current = parentOf(current)) {
    if (!(current instanceof view.HTMLElement)) continue;
    const style = view.getComputedStyle(current);
    if (current.hidden || current.hasAttribute('inert') || current.getAttribute('aria-hidden') === 'true'
      || style.display === 'none' || style.visibility === 'hidden' || style.visibility === 'collapse'
      || style.opacity === '0') return false;
  }
  return true;
}

export function cookieContext(button: HTMLElement): HTMLElement | null {
  const view = button.ownerDocument.defaultView;
  if (!view) return null;
  const ownText = normalize(button.textContent || '');
  const opensSettings = LABELS.manage.has(normalize(labelOf(button)));
  let container = parentOf(button) as HTMLElement | null;
  for (let depth = 0; container && depth < 8; depth++, container = parentOf(container) as HTMLElement | null) {
    if (container.tagName === 'BODY' || container.tagName === 'HTML') break;
    // Known CMP panels can be long and may describe personal data rather than cookies.
    if (container.matches(PLATFORM_CONTAINERS)) return container;
    const text = normalize(container.textContent || '');
    const hasCookieText = PATTERNS.cookie.test(text);
    if (!hasCookieText || text.length > 8000) continue;
    const identifier = normalize(`${container.id} ${container.getAttribute('class') || ''}`);
    // Footers wrap a lone "Cookie settings" link in such a class too. There, the
    // link itself is the only text about cookies.
    const explicitContainer = /cookie|cerez|consent/.test(identifier)
      && !(opensSettings && !PATTERNS.cookie.test(text.replace(ownText, ' ')));
    const dialog = container.matches('dialog[open], [role="dialog"], [role="alertdialog"], [aria-modal="true"]');
    const position = view.getComputedStyle(container).position;
    if (explicitContainer || dialog || position === 'fixed' || position === 'sticky') return container;
  }
  return null;
}

export function isAvailable(element: HTMLElement): boolean {
  if (element.matches(':disabled, [disabled], [aria-disabled="true"]')
    || closestDeep(element, '[aria-disabled="true"]') || !isVisible(element)) return false;
  if (element.tagName !== 'A') return true;
  // Never follow a link to another page; only in-page and script-driven links.
  const href = element.getAttribute('href');
  return href === null || href.startsWith('#') || isNoOpScriptLink(href);
}

/**
 * "javascript:void(0)" and its variants do nothing themselves; the page's own
 * click handler does the work, as with "#". Any other javascript: link runs
 * code of its own, which could navigate or do something else, so it is skipped.
 */
export function isNoOpScriptLink(href: string): boolean {
  return /^\s*javascript:\s*(?:void\s*\(?\s*0\s*\)?\s*;?|;)?\s*$/i.test(href);
}

export function findRejectButtons(document: Document): HTMLElement[] {
  const results: HTMLElement[] = [];
  for (const element of queryAllDeep(document, ACTIONABLE)) {
    if (!isRejectButton(element) || !isAvailable(element) || !cookieContext(element)) continue;
    results.push(element);
  }
  return results;
}
