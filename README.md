<div align="center">

<img src="public/icons/icon-128.png" alt="Cookie Decline logo" width="112" height="112">

# Cookie Decline

**Say no to optional cookies. Keep browsing.**

[![CI](https://github.com/Eray-Ogun-Ozdemir/cookie-decline/actions/workflows/ci.yml/badge.svg)](https://github.com/Eray-Ogun-Ozdemir/cookie-decline/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-2f6b4f.svg)](LICENSE)
![Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-4285F4?logo=googlechrome&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Languages](https://img.shields.io/badge/consent%20languages-EN%20%C2%B7%20DE%20%C2%B7%20TR-c0392b)

[**Try the live preview**](https://eray-ogun-ozdemir.github.io/cookie-decline/) · [Install](#install-in-chrome) · [Report a website](https://github.com/Eray-Ogun-Ozdemir/cookie-decline/issues/new?template=site-not-supported.yml) · [Türkçe](README.tr.md)

</div>

Cookie Decline is a Chrome extension that declines supported cookie consent requests, turns off recognized optional consent settings, and dismisses supported website notification prompts. It runs entirely in your browser: no backend, no telemetry, no tracking.

The popup and consent detection both support **English, German, Turkish, French, Spanish, Italian, Dutch, and Polish**.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/popup-dark.png">
    <img src="docs/images/popup.png" alt="Cookie Decline popup with the auto-decline switch turned on" width="300">
  </picture>
  &nbsp;&nbsp;
  <img src="docs/images/demo.png" alt="Demo page showing a German cookie banner with Alle ablehnen" width="480">
</p>

## Features

- Clicks recognized rejection options such as **Reject all**, **Alle ablehnen**, and **Tümünü reddet** within a cookie consent interface. Where a site offers no reject button, a necessary-only option such as **Only allow necessary cookies** or **Nur erforderliche Cookies zulassen** (Deutsche Bahn) counts as rejecting.
- Opens supported **Manage options** screens, switches off recognized optional consent and legitimate-interest settings, and saves the selection while preserving necessary cookies.
- Supports Google Funding Choices consent controls, including controls operated through their visible labels.
- Dismisses supported website notification prompts using **Not now**, **Jetzt nicht**, or **Daha Sonra**, including Netmera's custom control inside a matching frame.
- Detects consent interfaces that appear after the initial page load and runs in matching HTTP/HTTPS frames.
- Recognizes the markup of common consent platforms: OneTrust, Cookiebot, Didomi, Usercentrics, Osano, Google Funding Choices, Quantcast, Sourcepoint, TrustArc, CookieYes, Complianz, iubenda, Borlabs, and HubSpot. "Accept or subscribe" pages are left for you to decide.
- Works inside open Shadow DOM, as used by Usercentrics and other modern consent platforms.
- Shows how many prompts it declined: a badge on the toolbar icon for the open page, and counts for this page and in total in the popup.
- The popup is available in the same 8 languages, following Chrome's language, and switches to a dark theme with the system setting.
- Includes a global on/off switch, a switch for the current website, an install-free preview, and automated browser tests.

## How it works

```mermaid
flowchart LR
    A[Page changes] --> B{Notification prompt?}
    B -- yes --> N["Click #quot;Not now#quot;"]
    B -- no --> C{"#quot;Reject all#quot; inside a<br/>cookie interface?"}
    C -- yes --> R[Click reject]
    C -- no --> D{"#quot;Manage options#quot;?"}
    D -- yes --> M[Open settings] --> E[Turn off each recognized<br/>optional switch] --> S[Save choices]
    D -- no --> W[Wait for the next change]
```

Every action is tied to a recognized consent interface, each element is clicked at most once, and multi-step flows stop as soon as a control's meaning is unclear.

## Get started

Requirements: **Node.js 22.22 or later** (22 LTS or 24 LTS; see `.nvmrc`), npm, and Chrome to run the extension. Any modern browser can open the install-free preview.

Open this project folder in VS Code, then open **Terminal → New Terminal**:

```sh
npm ci
npm run check
```

`npm ci` installs the dependencies pinned in the lockfile. `npm run check` runs type checking, automated tests, and the production build.

## Preview without installing

Open the [live preview](https://eray-ogun-ozdemir.github.io/cookie-decline/), or run it locally:

```sh
npm run preview
```

Then open **http://127.0.0.1:4174** in your browser. The preview runs the same consent rules on the example page without installing an extension.

Use the language selector and try:

- **Show cookie banner** for a direct rejection.
- **Show after 2 seconds** for a delayed prompt.
- **Manage options flow** for a consent settings screen.
- **Show both prompts** for a notification request and cookie consent prompt together.
- **Shadow DOM banner** for a Usercentrics-style banner rendered inside a shadow root.
- The on/off switch to pause and resume automation.

The preview only affects its own example page. Chrome permissions, the extension popup, and behavior on other websites require the extension or the browser test suite.

## Install in Chrome

Download the latest `cookie-decline-vX.Y.Z.zip` from [Releases](https://github.com/Eray-Ogun-Ozdemir/cookie-decline/releases) and unzip it, or build it yourself:

1. Run `npm run build` to generate the `dist` folder.
2. Open `chrome://extensions` in Chrome.
3. Enable **Developer mode**.
4. Click **Load unpacked** and select the unzipped folder or this project's **dist** folder.
5. Pin **Cookie Decline** to the toolbar and reload any websites that were already open.

The extension is enabled by default. The main popup switch pauses or resumes automation across all sites, including open pages with an active content script.

The second switch pauses only the website in the current tab, including consent frames embedded in it. `www.example.com` and `example.com` count as one site; other subdomains, such as `shop.example.com`, are separate. The switch is unavailable on Chrome's own pages and on tabs that need a reload after installation.

## Test the installed extension

```sh
npm run demo
```

Open **http://127.0.0.1:4173** in Chrome. Unlike the install-free preview, this page relies on the installed extension to perform automatic actions.

- Test direct rejection in the three demo languages. The result should say **Declined**.
- Test a delayed banner.
- Pause the extension and show a banner: it should remain open. Resume automation: it should be declined.
- Run **Manage options flow**: advertising, analytics, and legitimate-interest settings should be off when saved; necessary cookies should remain enabled.
- Run **Show both prompts**: the notification request should be dismissed, and optional cookie settings should be declined.
- Run **Shadow DOM banner**: the banner inside the shadow root should be declined.
- Verify that the unrelated **Reject all** button outside the consent interface is never clicked automatically.

The example page does not create real cookies, request native notification permission, or send tracking requests. Real websites may remember previous consent choices and stop displaying their consent interface.

## Development

| Command | Purpose |
| --- | --- |
| `npm run dev` | Watch and rebuild TypeScript changes. |
| `npm run typecheck` | Check TypeScript types. |
| `npm test` | Run consent rules and lifecycle tests. |
| `npm run build` | Build the extension into `dist`. |
| `npm run check` | Run type checking, tests, and the build. |
| `npm run preview` | Start the install-free preview on port 4174. |
| `npm run demo` | Start the installed-extension demo on port 4173. |
| `npm run test:browser` | Test the extension in a separate Chromium profile. |
| `npm run build:site` | Build the install-free preview as a static site in `site`. |
| `npm run icons` | Regenerate the PNG icons from the SVG logo. |

After changing HTML, CSS, or the manifest, run `npm run build`. Then reload the extension at `chrome://extensions` and refresh the website being tested. The TypeScript watcher does not automatically copy changes from `public`.

VS Code build, check, demo, and preview tasks are also available.

### Browser tests

Install the test browser once:

```sh
npx playwright install chromium --no-shell
```

Then run:

```sh
npm run test:browser
```

The suite loads the extension into a separate temporary Chromium profile. It checks the three demo languages, multi-step preferences, stacked prompts, delayed banners, the popup switches, matching frames, unrelated controls, and stale-script cleanup after an extension reload. Screenshots are written to `.test-output`.

The setup follows Playwright's [Chrome extension testing guide](https://playwright.dev/docs/chrome-extensions).

### Reloading and troubleshooting

Reloading an extension invalidates its old content scripts on open pages. Refresh those pages to activate the current version. The extension handles invalidated or missing extension APIs by stopping the old script safely.

Chrome's **Errors** screen may retain entries from an earlier build. After rebuilding, reloading the extension, and refreshing the website, use **Clear all** to remove old entries. Investigate any errors that appear again.

### Adding support for another consent interface

Add explicit labels and contextual checks in `src/rules.ts`, `src/preferences.ts`, or `src/notifications.ts`. Add tests for both the intended action and similar-looking unrelated controls. Avoid generic text matching that could click buttons outside a consent interface. See [CONTRIBUTING.md](CONTRIBUTING.md) for details.

## Privacy and permissions

- The `storage` permission stores the global on/off preference, the names of websites you pause, and the number of declined prompts on your device. Resuming a website removes its name. The count for an open page is kept only until the tab loads another page or closes; the total holds a number, not where it came from.
- Content scripts run on HTTP/HTTPS pages to inspect consent interfaces and operate supported controls. Chrome may describe this as access to website data.
- The extension has no backend, account requirement, AI API integration, telemetry, or outbound data reporting.
- The popup asks the open page's content script for the site name, so the extension needs no `tabs` or `activeTab` permission.
- Browsing history and page content are not recorded or sent to a server by the extension.

## Current limitations

- Website coverage is limited to recognized labels, contexts, and controls. Arbitrary consent interfaces are not supported.
- Open shadow roots are supported; closed shadow roots cannot be reached by extensions and are not supported.
- Preference flows stop when a control's meaning or state is unknown, an optional setting cannot be disabled, or the flow exceeds 30 seconds or 100 actions.
- Necessary cookies are preserved. Reversed opt-out or objection checkboxes are not changed automatically.
- Links are clicked only when they stay on the page: no `href`, `#…`, or a `javascript:` link that does nothing itself, such as `javascript:void(0)`. Links to other pages and `javascript:` links that run code of their own are never clicked.
- Each action is attempted once per element to prevent repeated clicking. Some websites reuse existing controls when reopening a consent interface.
- Notification dismissal postpones a website's request. It does not permanently block notifications or operate Chrome's native permission dialogs.
- The extension uses the website's own controls. It does not independently verify that the site honors the recorded choice or stops all tracking.
- It does not delete existing cookies or block network requests.
- Chrome's internal pages and other pages where extensions are restricted are not supported.

## Project structure

| Path | Purpose |
| --- | --- |
| `src/dom.ts` | Helpers that search and walk through open shadow roots. |
| `src/locales/` | Button labels and keywords, one file per language. |
| `src/text.ts` | Text normalization for comparing labels. |
| `src/rules.ts` | Reject button detection, visibility checks, and consent context detection. |
| `src/runner.ts` | Action ordering, workflow state, and repeat-click prevention. |
| `src/preferences.ts` | Multi-step consent settings and safe selection saving. |
| `src/notifications.ts` | Website notification prompt dismissal. |
| `src/watcher.ts` | Page observation and scan scheduling, shared by the extension and the preview. |
| `src/content.ts` | Settings updates and extension lifecycle handling. |
| `src/stats.ts`, `src/background.ts` | Declined counts and the toolbar badge, kept by the service worker. |
| `src/site.ts` | Site names, paused sites, and settings defaults, shared by the content script and the popup. |
| `src/popup.ts`, `public/popup.*` | The extension popup. |
| `src/i18n.ts`, `public/_locales/` | Popup and extension description translations in 8 languages. |
| `src/preview.ts` | The install-free preview adapter. |
| `public/manifest.json` | Chrome extension configuration. |
| `public/icons/` | SVG logo master and transparent Chrome icons in 16, 32, 48, and 128 pixels. |
| `assets/branding/` | Logo source and export notes. |
| `demo/index.html` | The interactive example page. |
| `scripts/` | Build, local server, static preview, and browser testing tools. |
| `tests/` | Automated behavior tests. |
| `docs/images/` | README screenshots. |
| `.github/` | CI, release, and Pages workflows; issue and pull request templates. |

## References

- [Chrome content scripts](https://developer.chrome.com/docs/extensions/develop/concepts/content-scripts)
- [Chrome storage API](https://developer.chrome.com/docs/extensions/reference/api/storage)
- [Load an unpacked extension](https://developer.chrome.com/docs/extensions/get-started/tutorial/hello-world)
- [Debug Chrome extensions](https://developer.chrome.com/docs/extensions/get-started/tutorial/debug)

## Contributing and license

Contributions are welcome, especially new consent interfaces and languages. Read [CONTRIBUTING.md](CONTRIBUTING.md) and see [CHANGELOG.md](CHANGELOG.md) for release history.

Released under the [MIT License](LICENSE).
