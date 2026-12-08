# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Changed
- Page observation and scan scheduling now live in a shared `src/watcher.ts` used by both the content script and the preview, with dedicated tests.
- Node.js 22.22 or later is now required (Node 20 reached end of life). CI tests Node 22 and 24, and `.nvmrc` pins 22.
- Consent labels and keywords now live in one file per language under `src/locales/`, with tests that check each file.
- The version is written only in `package.json`. The build adds it to the manifest, and the popup reads it from there.
- Busy pages are scanned less often. After a few scans that find nothing, the delay doubles from 200 ms up to 2 s, and goes back to 200 ms when nodes are added, a control is clicked, or the tab becomes visible again. Open shadow roots are looked up once per scan.
- New logo: a cracked cookie shield. The SVG master lives in `public/icons/`, and `npm run icons` regenerates the PNG icons.

### Fixed
- Zara's cookie banner (OneTrust) was not declined in Germany and Spain. "Optionale Cookies deaktivieren" and "Rechazar opcionales" now count as rejecting, with "Disable optional cookies" and "İsteğe bağlı çerezleri devre dışı bırak" added as equivalents.
- Consent switches labeled "Non-necessary", "Not required", "Nicht erforderliche", or "Gerekli değil" were mistaken for necessary cookies and left on. They are now switched off before saving.
- A lone "Cookie preferences" link in a page footer (samsung.com, poste.it) was mistaken for a consent banner, so the settings opened on their own. The settings of a banner that was just declined also stay shut while it closes.
- Buttons inside an overlay that switches pointer events off for itself but not for its dialog (iubenda) were treated as unclickable.

### Added
- A dark theme for the popup that follows the system setting. Colors now live in CSS custom properties, and `tests/contrast.test.ts` checks every text color for 4.5:1 and every switch, dot, and focus color for 3:1 in both themes. The light theme's version number, footer, muted text, and off switch were below these ratios and are a little darker now.
- HubSpot's cookie banner. Its older version uses links to `javascript:void(0);` as buttons, so such links now count like `#` links. A `javascript:` link that runs code of its own is still never clicked. After the page has handled the click, the link's empty address is not opened, so Chrome logs no security policy error on the page.
- The popup and the extension description are translated into all 8 supported languages (Turkish, German, French, Spanish, Italian, Dutch, and Polish) with Chrome's `_locales` files, and follow Chrome's language. The browser test checks that each language fits in the popup.
- A count of declined prompts. The toolbar icon shows a badge for the open page, and the popup shows the count for this page and in total. Rejecting, saving settings after switching options off, and dismissing a notification prompt each count once. Counts stay on the device; the page count starts again when the tab loads a new page, including in-app navigation on single-page sites.
- Sourcepoint, TrustArc, CookieYes, Complianz, iubenda, and Borlabs consent interfaces, each checked on live sites. Short labels such as "Deny", "Ablehnen", and "Reddet" now count, but only on the platform's own reject button. On "accept or subscribe" pages nothing is clicked.
- "Functional", "Experience", and "Measurement" switches are recognized as optional, with equivalents in the other languages.
- A popup switch that pauses automation on the current website only, including consent frames embedded in it. Paused site names stay on the device, and no new permission is needed.
- Support for consent interfaces inside open Shadow DOM (such as Usercentrics): rules search and walk through open shadow roots, and the page watcher observes them.
- Cookie settings that open in a separate panel beside the banner, and categories shown as single radio buttons (enroutejewelry.com). "Preferences" and "Save my choice" are recognized, with German and Turkish equivalents.
- "More options" opens the cookie settings in all 8 languages when it is written on a button in a consent interface. Icon and dropdown menus with the same name are left alone. "Save & exit" is recognized in English and German.
- French, Spanish, Italian, Dutch, and Polish consent interfaces, settings screens, and notification prompts.
- English "Performance", "Targeting", "Preferences", and "Social media" switches are recognized as optional.
- A **Shadow DOM banner** demo and browser test.
- Deutsche Bahn (bahn.de) consent layer: "Only allow necessary cookies" / "Nur erforderliche Cookies zulassen" now counts as reject (with Turkish equivalents such as "Yalnızca gerekli çerezlere izin ver"), and its settings flow ("Allow selected cookies") is recognized. Links without an `href` are treated as buttons; links to other pages are still never clicked.
- MIT license, contribution guide, issue and pull request templates.
- GitHub Actions for checks, browser tests, tagged releases, and the GitHub Pages preview.
- `npm run build:site` builds the install-free preview as a static site.
- Turkish README.

## [0.2.1] - 2026-11-19

### Added
- Cookie Decline name, cookie-and-scissors logo, and Chrome icons.
- English popup and documentation.

### Fixed
- Content scripts left behind by an extension reload now stop safely instead of raising storage errors.

## [0.2.0] - 2026-11-19

### Added
- Multi-step consent flows: opens "Manage options", turns off recognized optional and legitimate-interest settings, then saves.
- Dismissal of website notification prompts, including Netmera's custom control.

## [0.1.0] - 2026-11-19

### Added
- First version: declines recognized cookie consent prompts in English, German, and Turkish.

[Unreleased]: https://github.com/Eray-Ogun-Ozdemir/cookie-decline/compare/a2c21eb...HEAD
[0.2.1]: https://github.com/Eray-Ogun-Ozdemir/cookie-decline/commit/a2c21eb
[0.2.0]: https://github.com/Eray-Ogun-Ozdemir/cookie-decline/commit/23b051f
[0.1.0]: https://github.com/Eray-Ogun-Ozdemir/cookie-decline/commit/5a3b585
