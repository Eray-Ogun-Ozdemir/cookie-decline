// Helpers that treat open shadow roots as part of the page. Consent platforms
// such as Usercentrics render their dialog inside a shadow root, which
// querySelectorAll, closest, contains, and parentElement do not cross.
// Closed shadow roots stay unreachable by design.

function isShadowRoot(node: Node | null): node is ShadowRoot {
  return node !== null && node.nodeType === 11 && 'host' in node;
}

/** The parent element, stepping from a shadow root's top level to its host. */
export function parentOf(element: Element): Element | null {
  if (element.parentElement) return element.parentElement;
  const parent = element.parentNode;
  return isShadowRoot(parent) ? parent.host : null;
}

/** Like Element.closest, but continues through shadow hosts. */
export function closestDeep<T extends Element = HTMLElement>(element: Element, selector: string): T | null {
  for (let current: Element | null = element; current; current = parentOf(current)) {
    if (current.matches(selector)) return current as T;
  }
  return null;
}

/** Like Node.contains, but also true for nodes inside nested open shadow roots. */
export function containsDeep(ancestor: Element, element: Element): boolean {
  for (let current: Element | null = element; current; current = parentOf(current)) {
    if (current === ancestor) return true;
  }
  return false;
}

type Root = Document | Element | ShadowRoot;

// Finding shadow roots walks every element under the root. One scan asks for
// the same roots several times, so the result is kept while a scan runs.
let rootCache: Map<Root, ShadowRoot[]> | undefined;

/**
 * Run `fn` with shadow-root lookups remembered until it returns. Use it around
 * work that does not change the page; nested calls share the outer cache.
 */
export function withShadowRootCache<T>(fn: () => T): T {
  if (rootCache) return fn();
  rootCache = new Map();
  try { return fn(); } finally { rootCache = undefined; }
}

/** Every open shadow root under `root`, including nested ones and `root`'s own. */
export function shadowRootsIn(root: Root): ShadowRoot[] {
  const cached = rootCache?.get(root);
  if (cached) return cached;
  const found = findShadowRoots(root);
  rootCache?.set(root, found);
  return found;
}

function findShadowRoots(root: Root): ShadowRoot[] {
  const found: ShadowRoot[] = [];
  const visit = (node: Root) => {
    if ('shadowRoot' in node && node.shadowRoot) {
      found.push(node.shadowRoot);
      visit(node.shadowRoot);
    }
    for (const element of node.querySelectorAll('*')) {
      if (element.shadowRoot) {
        found.push(element.shadowRoot);
        visit(element.shadowRoot);
      }
    }
  };
  visit(root);
  return found;
}

/** Like querySelectorAll, but also searches open shadow roots under `root`. */
export function queryAllDeep<T extends Element = HTMLElement>(root: Root, selector: string): T[] {
  const results = Array.from(root.querySelectorAll<T>(selector));
  for (const shadow of shadowRootsIn(root)) results.push(...shadow.querySelectorAll<T>(selector));
  return results;
}

/** Look up an id in the element's own tree, so aria-labelledby works inside shadow roots. */
export function byIdInTree(element: Element, id: string): Element | null {
  const root = element.getRootNode() as Document | ShadowRoot;
  return typeof root.getElementById === 'function' ? root.getElementById(id) : element.ownerDocument.getElementById(id);
}
