/** Storage defaults. `pausedSites` holds site names as returned by `siteName`. */
export const DEFAULT_SETTINGS: { enabled: boolean; pausedSites: string[] } = { enabled: true, pausedSites: [] };

/** Sent by the popup to the top frame's content script, which replies with a SiteReply. */
export const GET_SITE = 'get-site';
export type SiteReply = { site: string };

/** The name a site is paused under: its hostname without "www.". Subdomains are separate sites. */
export function siteName(hostname: string): string {
  return hostname.toLowerCase().replace(/^www\./, '');
}

/** Stored values can be missing or malformed; treat anything unexpected as "not paused". */
export function readPausedSites(value: unknown): string[] {
  return Array.isArray(value) ? value.filter(site => typeof site === 'string') : [];
}

/**
 * The site shown in the address bar. Consent interfaces often run in a frame
 * from another domain, and must follow the page they are shown on.
 */
export function pageSite(view: Window): string {
  const ancestors = view.location.ancestorOrigins;
  if (ancestors?.length) {
    try {
      return siteName(new URL(ancestors[ancestors.length - 1]).hostname);
    } catch {
      // An opaque ancestor is reported as "null"; fall through.
    }
  }
  try {
    return siteName(view.top!.location.hostname);
  } catch {
    // The top page is from another origin and cannot be read.
    return siteName(view.location.hostname);
  }
}
