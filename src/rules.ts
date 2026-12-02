import { byIdInTree, closestDeep, parentOf, queryAllDeep } from './dom';

// Links without an href are script-driven controls (DB's "Cookie settings").
export const ACTIONABLE = 'button, a, [role="button"], input[type="button"], input[type="submit"]';

const CMP_CONTAINERS = [
  '#onetrust-banner-sdk',
  '#onetrust-consent-sdk',
  '#CybotCookiebotDialog',
  '#didomi-host',
  '#usercentrics-root',
  '.osano-cm-dialog',
  '[data-testid="uc-banner"]',
  '.fc-consent-root',
  '.fc-dialog',
  '.qc-cmp2-container',
].join(',');

export function normalize(value: string): string {
  return value.replace(/[İIı]/g, 'i').toLowerCase().normalize('NFD')
    .replace(/\p{M}/gu, '').replace(/\s+/g, ' ').trim().replace(/[.!…]+$/u, '').trim();
}

const REJECT_LABELS = new Set([
  'tümünü reddet', 'hepsini reddet', 'tüm çerezleri reddet', 'çerezleri reddet',
  'isteğe bağlı çerezleri reddet', 'zorunlu olmayan çerezleri reddet',
  'yalnızca gerekli çerezler', 'sadece gerekli çerezler',
  'yalnızca zorunlu çerezler', 'sadece zorunlu çerezler',
  'yalnızca gerekli çerezlere izin ver', 'sadece gerekli çerezlere izin ver',
  'yalnızca zorunlu çerezlere izin ver', 'sadece zorunlu çerezlere izin ver',
  'yalnızca gerekli çerezleri kabul et', 'sadece gerekli çerezleri kabul et',
  'reject all', 'reject all cookies', 'reject cookies', 'decline all', 'decline all cookies',
  'reject optional cookies', 'reject non-essential cookies', 'reject nonessential cookies',
  'only necessary cookies', 'necessary cookies only', 'essential cookies only',
  'use necessary cookies only', 'continue without accepting',
  'only allow necessary cookies', 'allow only necessary cookies', 'allow necessary cookies only',
  'only allow essential cookies', 'allow only essential cookies',
  'alle ablehnen', 'alle cookies ablehnen', 'cookies ablehnen',
  'nur notwendige cookies', 'nur erforderliche cookies', 'nur essenzielle cookies',
  'nur notwendige cookies verwenden', 'ohne zustimmung fortfahren',
  'nur erforderliche cookies zulassen', 'nur notwendige cookies zulassen',
  'nur erforderliche cookies erlauben', 'nur notwendige cookies erlauben',
].map(normalize));

export function isRejectLabel(label: string): boolean {
  return REJECT_LABELS.has(normalize(label));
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
  // Walk through shadow hosts too: a hidden host hides its whole shadow tree.
  for (let current = element as Element | null; current; current = parentOf(current)) {
    if (!(current instanceof view.HTMLElement)) continue;
    const style = view.getComputedStyle(current);
    if (current.hidden || current.hasAttribute('inert') || current.getAttribute('aria-hidden') === 'true'
      || style.display === 'none' || style.visibility === 'hidden' || style.visibility === 'collapse'
      || style.opacity === '0' || style.pointerEvents === 'none') return false;
  }
  return true;
}

export function cookieContext(button: HTMLElement): HTMLElement | null {
  const view = button.ownerDocument.defaultView;
  if (!view) return null;
  let container = parentOf(button) as HTMLElement | null;
  for (let depth = 0; container && depth < 8; depth++, container = parentOf(container) as HTMLElement | null) {
    if (container.tagName === 'BODY' || container.tagName === 'HTML') break;
    // Known CMP panels can be long and may describe personal data rather than cookies.
    if (container.matches(CMP_CONTAINERS)) return container;
    const text = normalize(container.textContent || '');
    const hasCookieText = /\b(cookie\w*|cerez\w*)\b/.test(text);
    if (!hasCookieText || text.length > 8000) continue;
    const identifier = normalize(`${container.id} ${container.getAttribute('class') || ''}`);
    const explicitContainer = container.matches(CMP_CONTAINERS)
      || /cookie|cerez|consent/.test(identifier);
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
  return href === null || href.startsWith('#');
}

export function findRejectButtons(document: Document): HTMLElement[] {
  const results: HTMLElement[] = [];
  for (const element of queryAllDeep(document, ACTIONABLE)) {
    if (!isRejectLabel(labelOf(element)) || !isAvailable(element) || !cookieContext(element)) continue;
    results.push(element);
  }
  return results;
}
