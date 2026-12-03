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

## Adding a consent interface or language

1. Add explicit labels and contextual checks in `src/rules.ts` (direct rejection), `src/preferences.ts` (multi-step settings), or `src/notifications.ts` (notification prompts).
2. Add tests in `tests/` for **both** the intended action **and** similar-looking unrelated controls. The extension must never click a "Reject all" button outside a consent interface.
3. Prefer exact labels and known containers over broad text matching.
4. Run `npm run check` and, for page behavior changes, `npm run test:browser`.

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
