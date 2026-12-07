type Platform = {
  /** The platform's own banner, dialog, or settings panel. Everything inside is consent UI. */
  containers: string[];
  /** The platform's own reject button. Here a short label such as "Deny" is clear enough. */
  reject?: string;
  /** The platform's own button for the detailed settings. */
  manage?: string;
  /**
   * The settings screen often has no way to reject everything, so it is opened
   * only through `manage` and a label from `platformManage`.
   */
  strictManage?: boolean;
};

/** Consent platforms recognized by their markup, whatever the website looks like. */
const PLATFORMS: Record<string, Platform> = {
  oneTrust: { containers: ['#onetrust-banner-sdk', '#onetrust-consent-sdk'] },
  cookiebot: { containers: ['#CybotCookiebotDialog'] },
  didomi: { containers: ['#didomi-host'] },
  usercentrics: { containers: ['#usercentrics-root', '[data-testid="uc-banner"]'] },
  osano: { containers: ['.osano-cm-dialog'] },
  fundingChoices: { containers: ['.fc-consent-root', '.fc-dialog'] },
  quantcast: { containers: ['.qc-cmp2-container'] },
  // Runs in its own frame. Many news sites use it for "accept or subscribe", where
  // the settings lead nowhere; only a button that promises rejecting is opened.
  sourcepoint: {
    containers: ['.message-container > #notice', '#privacy-manager.message-container'],
    reject: '.sp_choice_type_13, .sp_choice_type_REJECT_ALL',
    manage: '.sp_choice_type_12',
    strictManage: true,
  },
  trustArc: {
    containers: ['#truste-consent-track', '.truste_box_overlay'],
    reject: '#truste-consent-required, #truste-consent-required2',
  },
  cookieYes: {
    containers: ['.cky-consent-container', '.cky-modal'],
    reject: '.cky-btn-reject',
    manage: '.cky-btn-customize',
  },
  complianz: {
    containers: ['.cmplz-cookiebanner'],
    reject: '.cmplz-deny',
    manage: '.cmplz-view-preferences',
  },
  iubenda: {
    containers: ['#iubenda-cs-banner', '#iubenda-iframe'],
    reject: '.iubenda-cs-reject-btn',
    manage: '.iubenda-cs-customize-btn',
  },
  borlabs: { containers: ['#BorlabsCookieBox'] },
  // HubSpot's banner (didomi.io and many other B2B sites) uses links with
  // href="javascript:void(0);" as its buttons.
  hubSpot: {
    containers: ['#hs-eu-cookie-confirmation'],
    reject: '#hs-eu-decline-button',
  },
};

const all = Object.values(PLATFORMS);
const selector = (parts: (string | undefined)[]) => parts.filter(Boolean).join(', ');

export const PLATFORM_CONTAINERS = selector(all.flatMap(platform => platform.containers));
export const PLATFORM_REJECT = selector(all.map(platform => platform.reject));
export const PLATFORM_MANAGE = selector(all.map(platform => platform.manage));
export const STRICT_MANAGE_CONTAINERS = selector(all.filter(platform => platform.strictManage).flatMap(platform => platform.containers));
