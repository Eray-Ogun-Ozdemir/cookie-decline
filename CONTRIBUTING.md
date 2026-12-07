# Contributing to Cookie Decline

Thanks for helping! The most valuable contributions are support for new consent interfaces and languages, with tests.

## Setup

```sh
npm ci
npm run check
```

See the [README](README.md#development) for the full list of commands.

## Reporting a website

Use the **Website not supported** issue template. Include the URL, the exact button labels, and the consent platform if you know it.

## Adding a language

1. Copy `src/locales/en.ts` to a file named after the language code, such as `fr.ts`, and replace the labels and patterns. `src/locales/types.ts` explains each field.
2. Register it in `src/locales/index.ts` (one import and one entry in `LOCALES`).
3. Add behavior tests as described below. `tests/locales.test.ts` checks the file itself automatically.

## Translating the popup

The popup and the extension description use Chrome's own translation files in `public/_locales/`. Chrome picks the folder that matches its language and falls back to English.

1. Copy `public/_locales/en/messages.json` to a folder named after the language code, such as `public/_locales/fr/`. Translate each `message` and set `htmlLang` to the folder name. The `description` fields are notes for translators and can be left out.
2. Keep `$COUNT$` in the two count messages; the number is shown there in bold. Keep `extensionDescription` within 132 characters.
3. A new consent language in `src/locales/` needs a popup translation too; `tests/i18n.test.ts` checks that both lists match. The browser test opens the popup in every folder of `public/_locales/` and checks that the popup still fits in 360 × 600 pixels. On macOS Chromium ignores `--lang` and uses the system language, so that check runs fully on Linux (CI).

## Adding a consent interface

1. Add missing button labels to the matching file in `src/locales/`. Contextual checks belong in `src/rules.ts` (direct rejection), `src/preferences.ts` (multi-step settings), or `src/notifications.ts` (notification prompts).
2. If the website uses a consent platform, add the platform's container and its own reject button to `src/platforms.ts`. Short labels such as "Deny" belong in `platformReject`, which counts only on those buttons.
3. Add tests in `tests/` for **both** the intended action **and** similar-looking unrelated controls. The extension must never click a "Reject all" button outside a consent interface.
4. Prefer exact labels and known containers over broad text matching.
5. Run `npm run check` and, for page behavior changes, `npm run test:browser`.

## Safety principles

- Only decline or turn off optional consent. Never accept, and never change necessary settings.
- Stop when a control's meaning or state is unclear.
- Click each element at most once.
- No network requests, telemetry, or remote code.

## Commits and releases

- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `docs:` …).
- Add user-facing changes to `CHANGELOG.md` under **Unreleased**.
- The version is written only in `package.json` (and its lockfile). `npm run build` adds it to `dist/manifest.json`, and the popup reads it from there.
- To release, run `npm version X.Y.Z --no-git-tag-version`, move the **Unreleased** changelog entries under the new version, and merge to `main`. Then push a `vX.Y.Z` tag on `main`. The release workflow checks that the tag matches and attaches the packaged extension zip.
