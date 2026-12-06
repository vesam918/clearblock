# ClearBlock

A modern, transparent, privacy-first ad and tracker blocker for Chrome and other Chromium browsers.

ClearBlock is a clean Manifest V3 rebuild of an archived AdBlock 6.49.0 package. It removes legacy account, payment, telemetry, remote-service, and promotional code and replaces it with a small, auditable extension.

## Features

- **200,000+ packaged network rules** for advertising, tracking, and common annoyances
- Consent-banner handling that refuses optional cookies (bundled MIT-licensed Consent-O-Matic engine plus a conservative local fallback)
- Keeps working next to other ad blockers: if Chrome's shared rule pool is short, it enables the lists that fit and says which one is off
- Master pause/resume control
- Independent ad, tracker, and annoyance rulesets
- YouTube network filtering plus cleanup of clearly identified rendered ad containers
- Per-site allowlist from the popup
- Custom domain blocklist
- Local blocked-request statistics and per-tab badge
- Settings export
- Light/dark theme, keyboard focus states, and responsive options UI
- No account, analytics, telemetry, affiliate links, remote code, or backend

## Install from source

1. Run `npm ci` and `npm run build`.
2. Open `chrome://extensions`.
3. Enable **Developer mode**.
4. Choose **Load unpacked** and select this repository's `dist/` directory.
5. Pin ClearBlock to the toolbar.

> Chrome Web Store publication is separate from GitHub distribution and requires a developer account and policy review.

## Development

Requires Node.js 22 or later.

```bash
npm ci
npm test
npm run lint
npm run validate
npm run build
npm run package
```

`npm run check` runs linting, tests, package validation, and a clean build. The release ZIP is written to `release/`.

## Architecture

- `src/manifest.json` — least-privilege Manifest V3 configuration
- `src/background.js` — module service worker: settings, ruleset control (with shared-quota fallback), allow/block rules, and local statistics
- `src/consent-o-matic/` — bundled Consent-O-Matic engine (MIT)
- `src/consent-heuristics.js`, `src/consent-fallback.js` — local fallback for consent banners the engine does not recognise
- `src/focus-fastpath.js` — site-specific consent handling for focus.de
- `src/core.js` — pure validation and rule-building helpers
- `src/popup.*` — current-site and master controls
- `src/options.*` — full settings, lists, statistics, and export
- `src/rules/` — packaged Declarative Net Request rules
- `tests/` — Node test suite
- `scripts/` — deterministic validation, build, packaging, and icon tasks
- `legacy-adblock-6.49.0/` — local predecessor snapshot for audit only; excluded from releases and from the public Git repository

## Filter provenance

The packaged rules are generated from the GPL-3.0-only `@adguard/dnr-rulesets` project:

- AdGuard Base filter (`ruleset_2`)
- AdGuard Tracking Protection filter (`ruleset_3`)
- AdGuard Cookie Notices, Popups, Mobile App Banners, Other Annoyances, and Widgets filters (`ruleset_18`–`ruleset_22`)

The rules are copied into the extension at development time; the installed extension does not fetch or execute remote code. The only network request ClearBlock makes itself is Consent-O-Matic refreshing its public JSON consent-rule definitions from GitHub; those are data, never executed. See [NOTICE](NOTICE).

## Consent banners

ClearBlock refuses optional cookies; it never clicks "accept".

1. The bundled Consent-O-Matic engine handles known consent platforms (OneTrust, Didomi, Sourcepoint and others) with every optional category set to off.
2. For banners it does not know, a local fallback clicks only explicit "reject" or "necessary only" controls, opening a banner's settings first if needed.
3. If a banner blocks the page and offers no safe rejection control, ClearBlock hides it and restores scrolling without making a choice. Some sites then stay limited until you choose yourself.

The fallback is off while ClearBlock is paused and on allowlisted sites.

## Running next to another ad blocker

Chrome gives all extensions one shared pool of static filtering rules. ClearBlock's three lists use about 202,000 rules, so another blocker can leave too little room. ClearBlock then keeps protection on with the lists that fit (priority: Advertising, Annoyances, Tracking), shows which list is off in the popup and settings, and retries when the popup opens.

## Privacy and permissions

ClearBlock uses:

- `declarativeNetRequest` to apply packaged and user-created rules
- `declarativeNetRequestFeedback` to count matched rules locally
- `storage` to retain settings locally
- `tabs` to identify/reload the active tab and maintain its badge
- `<all_urls>` host access to apply filtering and handle consent banners, including those in embedded frames

Read the full [privacy policy](PRIVACY.md).

## YouTube behavior and reference review

ClearBlock keeps its packaged network rules active on YouTube and removes clearly identified rendered ad containers. The earlier compatibility option was removed because it overrode those rules and could allow ads through. YouTube serves some video ads from the same infrastructure as requested media, so a Manifest V3 extension cannot honestly guarantee that every in-stream ad will always be blocked without risking playback.

ClearBlock is not a YouTube client modification. It does **not** spoof page globals, force playback, reload around detection, download videos, bypass access controls, or unlock paid Premium features.

Three requested repositories were reviewed:

- [`TheRealJoelmatic/RemoveAdblockThing`](https://github.com/TheRealJoelmatic/RemoveAdblockThing) is MIT-licensed, but its core behavior bypasses YouTube's ad-block enforcement through page-global manipulation, forced refreshes, DOM removal, and a remote update check. None of that code is included.
- [`Gryphonulbeam/YouTube-Premium-Mod-2026`](https://github.com/Gryphonulbeam/YouTube-Premium-Mod-2026) does not contain an extension or desktop client implementation. It is an unlicensed download landing page whose configuration points to an obfuscated third-party domain. No code, assets, downloads, or claims from it are included.
- [`Tonwalter888/YouMod`](https://github.com/Tonwalter888/YouMod) is GPL-3.0, but it is an Objective-C/Logos tweak injected into the native iOS YouTube app, not a Chromium extension. Its ad-removal and downloader code relies on private app classes, decrypted IPA modification, signed playback requests, and native media processing that are unavailable to Chrome extensions. It is reference-only; no source was copied.

## Known limitation

About 1,000 filter rules redirect scripts to neutral stand-ins under `/web-accessible-resources/redirects/`. Those files are not yet packaged, so Chrome blocks those requests instead. Most sites are unaffected, but some video players or pages that expect an ad script to exist can break. Packaging the redirect resources from `@adguard/dnr-rulesets` and declaring them under `web_accessible_resources` fixes this.

## Contributing and security

See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md). Bug reports and focused pull requests are welcome.

## License

GPL-3.0. See [LICENSE](LICENSE). Third-party attribution is in [NOTICE](NOTICE), and notices for the archived predecessor remain inside its directory.
