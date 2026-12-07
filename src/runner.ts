import { containsDeep, withShadowRootCache } from './dom';
import { findRejectButtons, isNoOpScriptLink } from './rules';
import { findNotificationDismissButtons } from './notifications';
import { canSave, findManageButtons, nextPreferenceAction, preferencePanels, preferenceScope } from './preferences';

export type Runner = ReturnType<typeof createRunner>;

export type RunnerOptions = {
  /** Called after a click that declines a prompt: a reject, a save after switching options off, or a dismissal. */
  onDecline?: () => void;
};

/** Actions that finish a prompt. Opening settings and switching an option off are steps on the way. */
const DECLINING = new Set(['reject', 'save', 'dismiss']);

/** Click at most once per element, even if a site's banner does not disappear. */
export function createRunner(document: Document, options: RunnerOptions = {}) {
  let enabled = false;
  const attempted = new WeakMap<HTMLElement, Set<string>>();
  let flow: { scope: HTMLElement; openBefore: HTMLElement[]; started: number; steps: number } | undefined;

  function hasAttempted(element: HTMLElement, kind: string): boolean {
    return attempted.get(element)?.has(kind) || false;
  }

  function markAttempted(element: HTMLElement, kind: string) {
    const kinds = attempted.get(element) || new Set<string>();
    kinds.add(kind);
    attempted.set(element, kinds);
  }

  function click(element: HTMLElement, kind: string): boolean {
    if (hasAttempted(element, kind)) return false;
    markAttempted(element, kind);
    press(element);
    if (DECLINING.has(kind)) options.onDecline?.();
    return true;
  }

  /**
   * A click on a "javascript:void(0)" link runs the page's own handlers, then
   * Chrome tries to open the javascript: address. From an extension that is
   * blocked by the extension's security policy and logged as an error on the
   * page, although the address does nothing. Cancel that step once the page's
   * handlers have run: a listener on the window is the last one to see the click.
   */
  function press(element: HTMLElement) {
    const href = element.tagName === 'A' ? element.getAttribute('href') : null;
    const view = element.ownerDocument.defaultView;
    if (href === null || !isNoOpScriptLink(href) || !view) {
      element.click();
      return;
    }
    const cancel = (event: Event) => {
      if (event.composedPath()[0] === element) event.preventDefault();
    };
    view.addEventListener('click', cancel);
    try {
      element.click();
    } finally {
      view.removeEventListener('click', cancel);
    }
  }

  return {
    setEnabled(value: boolean) { enabled = value; },
    /** Click the next consent control, if any. Returns whether it clicked. */
    scan(): boolean {
      if (!enabled) return false;
      // The page does not change until the single click at the end of a scan.
      return withShadowRootCache(next);
    },
  };

  function next(): boolean {
    const dismiss = findNotificationDismissButtons(document).find(button => !hasAttempted(button, 'dismiss'));
    if (dismiss) return click(dismiss, 'dismiss');

    const reject = findRejectButtons(document).find(button => !hasAttempted(button, 'reject'));
    if (reject) {
      if (flow && containsDeep(flow.scope, reject)) flow = undefined;
      // A banner can stay visible while it closes. Do not open its settings then.
      const scope = preferenceScope(reject);
      for (const manage of findManageButtons(document)) {
        if (containsDeep(scope, manage)) markAttempted(manage, 'manage');
      }
      return click(reject, 'reject');
    }

    if (flow && (Date.now() - flow.started > 30_000 || flow.steps >= 100)) flow = undefined;
    if (flow && !(flow.scope.isConnected && canSave(flow.scope))) {
      // Some sites open the settings as a separate panel beside the banner. Follow
      // it only if it is the one cookie panel that appeared after our click.
      const { openBefore } = flow;
      const opened = preferencePanels(document).filter(panel => !openBefore.includes(panel));
      if (opened.length === 1) flow.scope = opened[0];
    }
    if (flow && !flow.scope.isConnected) flow = undefined;
    if (flow) {
      const action = nextPreferenceAction(flow.scope);
      if (!action || hasAttempted(action.element, action.kind)) return false;
      flow.steps++;
      if (action.kind === 'save') flow = undefined;
      return click(action.element, action.kind);
    }

    const manage = findManageButtons(document).find(button => !hasAttempted(button, 'manage'));
    if (!manage) return false;
    // Keep a CMP-specific scope so another dialog can never inherit a save action.
    flow = { scope: preferenceScope(manage), openBefore: preferencePanels(document), started: Date.now(), steps: 0 };
    return click(manage, 'manage');
  }
}
