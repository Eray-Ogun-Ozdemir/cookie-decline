import { closestDeep, parentOf, queryAllDeep } from './dom';
import { LABELS, PATTERNS } from './locales';
import { PLATFORM_MANAGE, STRICT_MANAGE_CONTAINERS } from './platforms';
import { ACTIONABLE, cookieContext, isAvailable, isVisible, labelOf } from './rules';
import { normalize } from './text';

const CONTROLS = 'input[type="checkbox"], input[type="radio"], [role="switch"], [role="checkbox"]';
const STABLE_ROOTS = '#onetrust-consent-sdk, #CybotCookiebotDialog, #didomi-host, #usercentrics-root, .fc-consent-root, .qc-cmp2-container';

export function findManageButtons(document: Document): HTMLElement[] {
  const buttons = queryAllDeep(document, ACTIONABLE);
  // A button that names the cookie settings goes before a general "More options".
  return [
    ...buttons.filter(button => isPlatformManage(button)
      || (LABELS.manage.has(normalize(labelOf(button))) && !closestDeep(button, STRICT_MANAGE_CONTAINERS))),
    ...buttons.filter(button => isMoreOptions(button) && !closestDeep(button, STRICT_MANAGE_CONTAINERS)),
  ].filter(button => isAvailable(button) && cookieContext(button));
}

function isPlatformManage(button: HTMLElement): boolean {
  return button.matches(PLATFORM_MANAGE) && LABELS.platformManage.has(normalize(labelOf(button)));
}

/** "More options" written on the button. Icon and dropdown menus use the same name and are left alone. */
function isMoreOptions(button: HTMLElement): boolean {
  if (!LABELS.moreOptions.has(normalize(labelOf(button)))) return false;
  const text = button.tagName === 'INPUT' ? (button as HTMLInputElement).value : button.textContent || '';
  const popup = button.getAttribute('aria-haspopup');
  return LABELS.moreOptions.has(normalize(text)) && (!popup || popup === 'false' || popup === 'dialog');
}

export function preferenceScope(button: HTMLElement): HTMLElement {
  const context = cookieContext(button)!;
  // The intro can be hidden when settings replace it in a sibling panel. Keep
  // the enclosing dialog, rather than accidentally following only the intro.
  return closestDeep(context, STABLE_ROOTS)
    || closestDeep(context, '[role="dialog"], [role="alertdialog"], dialog')
    || context;
}

function saveButtons(root: Document | HTMLElement): HTMLElement[] {
  return queryAllDeep(root, ACTIONABLE)
    .filter(button => LABELS.save.has(normalize(labelOf(button))) && isAvailable(button));
}

/** Every open cookie settings panel that has a save button. */
export function preferencePanels(document: Document): HTMLElement[] {
  return [...new Set(saveButtons(document).filter(cookieContext).map(preferenceScope))];
}

export function canSave(scope: HTMLElement): boolean {
  return saveButtons(scope).length > 0;
}

/** Consent switches. A radio counts only when it is alone in its group and so acts as a switch. */
function consentControls(scope: HTMLElement): HTMLElement[] {
  const controls = queryAllDeep(scope, CONTROLS);
  return controls.filter(control => {
    if (!control.matches('input[type="radio"]')) return true;
    const { name, form } = control as HTMLInputElement;
    const root = control.getRootNode();
    return !name || !controls.some(other => other !== control && other.matches('input[type="radio"]')
      && (other as HTMLInputElement).name === name && (other as HTMLInputElement).form === form
      && other.getRootNode() === root);
  });
}

function controlTarget(control: HTMLElement): HTMLElement | null {
  if (isVisible(control)) return control;
  if (control.tagName !== 'INPUT') return null;
  return Array.from((control as HTMLInputElement).labels || []).find(isVisible) || null;
}

function controlLabel(control: HTMLElement): string {
  const aria = control.getAttribute('aria-label');
  if (aria !== null) return normalize(aria);
  if (control.getAttribute('aria-labelledby')) return normalize(labelOf(control));
  if (control.tagName === 'INPUT') {
    const labels = Array.from((control as HTMLInputElement).labels || []).map(label => label.textContent || '').join(' ');
    if (labels.trim()) return normalize(labels);
  }
  // Custom switches often place their heading beside the switch rather than inside it.
  let row = parentOf(control);
  for (let depth = 0; row && depth < 3; depth++, row = parentOf(row)) {
    const text = normalize(row.textContent || '');
    if (text && text.length < 400 && row.querySelectorAll(CONTROLS).length === 1) return text;
  }
  return normalize(control.textContent || '');
}

function category(control: HTMLElement): 'necessary' | 'optional' | 'unknown' {
  const label = controlLabel(control);
  // Opt-out checkboxes have reversed meaning; never treat them as consent switches.
  if (PATTERNS.optOut.test(label)) return 'unknown';
  if (PATTERNS.nonEssential.test(label)) return 'optional';
  if (PATTERNS.necessary.test(label)) return 'necessary';
  // Funding Choices exposes these as explicit consent and legitimate-interest controls.
  if (control.matches('input.fc-preference-consent, input.fc-preference-legitimate-interest')
    && closestDeep(control, '.fc-consent-root')) return 'optional';
  if (PATTERNS.optional.test(label)) return 'optional';
  return 'unknown';
}

function checked(control: HTMLElement): boolean | null {
  if (control.tagName === 'INPUT') {
    const input = control as HTMLInputElement;
    return input.indeterminate ? null : input.checked;
  }
  const state = control.getAttribute('aria-checked');
  return state === 'true' ? true : state === 'false' ? false : null;
}

export type PreferenceAction = { element: HTMLElement; kind: 'disable' | 'save' };

/** Save only after every visible consent control has a known meaning and is off. */
export function nextPreferenceAction(scope: HTMLElement): PreferenceAction | null {
  if (!scope.isConnected) return null;
  if (scope.matches('[aria-busy="true"]') || queryAllDeep(scope, '[aria-busy="true"]').some(isVisible)) return null;
  const save = saveButtons(scope)[0];
  if (!save) return null;
  let visibleControls = 0;
  let next: HTMLElement | undefined;
  for (const control of consentControls(scope)) {
    const target = controlTarget(control);
    if (!target) continue;
    visibleControls++;
    const kind = category(control);
    if (kind === 'necessary') continue;
    const value = checked(control);
    if (kind === 'unknown' || value === null) return null;
    if (value) {
      if (control.matches(':disabled, [disabled], [aria-disabled="true"], [readonly]') || !isAvailable(target)) return null;
      next ??= target;
    }
  }
  if (!visibleControls) return null;
  return next ? { element: next, kind: 'disable' } : { element: save, kind: 'save' };
}
