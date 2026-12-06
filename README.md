# ClearBlock

**Fast, private ad and tracker blocking for Chrome that also refuses cookie banners for you.**

ClearBlock removes ads, stops trackers, cuts down on pop-ups and widgets, and answers cookie-consent banners with "no" on your behalf. All of it runs on your device, with no account, no analytics and no data sent anywhere.

---

## Why ClearBlock

- **Pages load cleaner and faster.** More than 200,000 filter rules stop ads, trackers and annoyances before they download, saving bandwidth, battery and time.
- **You stop clicking cookie banners.** ClearBlock rejects optional cookies on thousands of sites automatically and never clicks "Accept".
- **YouTube ads become a calm break.** Ads are skipped the moment YouTube allows it. Until then they're muted under a countdown, and if you switch tabs your video waits for you, so you never miss a second.
- **Your browsing stays yours.** ClearBlock has no account, no telemetry and no server. Your settings and counters never leave your browser.
- **It's light on your computer.** Filtering runs inside Chrome's own built-in blocking engine (Manifest V3), so ClearBlock doesn't read or slow down your traffic, and it keeps working even while its background script is idle.
- **You stay in control.** One switch pauses everything. One click allows a site you want to support. You can add your own domains to block.
- **It works alongside other blockers.** If another blocker is installed, ClearBlock keeps protecting you with the lists that fit and tells you exactly what's off.
- **It's open and checkable.** The full source code is public under the GPL-3.0 licence, with automated tests.

---

## Features

### 1. Ad, tracker and annoyance filtering

ClearBlock comes with three filter lists that you can switch on or off independently:

| List | What it stops | Rules |
|---|---|---|
| **Advertising** | Ad networks, ad scripts, banner and video-ad servers | about 75,700 |
| **Tracking** | Analytics, tracking pixels, fingerprinting and data-collection endpoints | about 119,400 |
| **Annoyances** | Cookie notices, newsletter and push-notification prompts, "open in app" banners and social widgets | about 6,600 |

The lists are packaged inside the extension, so blocking starts the moment ClearBlock is installed, with nothing to download.

### 2. Cookie banners refused automatically

ClearBlock answers consent banners in three steps:

1. **Known banner systems** (OneTrust, Didomi, Sourcepoint, Quantcast, Cookiebot and many more) are handled by a built-in consent engine with a rule library it keeps up to date. It opens the banner's settings and turns off every optional category: preferences, performance, analytics, content personalisation, advertising and "other". Only strictly necessary cookies remain.
2. **Unknown banners** are handled by a careful fallback. It clicks only buttons that clearly mean refuse, such as "Reject all", "Necessary only", "Alle ablehnen" or "Tout refuser", in English, German, French, Italian and Spanish. If there's only a "Settings" button, it opens it and looks for a refuse button there. It never clicks "Accept", "Close", "Continue with ads" or subscription offers.
3. **Banners that block the page and offer no way to refuse** are hidden, and page scrolling is restored. No choice is made, so the site has no consent to use optional cookies.

The fallback rests while protection is paused and on sites you've allowed.

### 3. Calmer YouTube

- **Page ads removed.** Feed ads, promoted videos, search ads, banner promotions and the ad panel beside the video are removed from the page.
- **Ads skipped for you.** As soon as YouTube makes an ad skippable, ClearBlock presses YouTube's own **Skip** button, for every ad in a break.
- **Calm ad breaks.** Until an ad can be skipped, or for ads that can't be skipped at all, ClearBlock:
  - mutes the ad and restores your sound afterwards;
  - covers it with a calm screen: *"Ad break · muted. Your video continues in 0:12"*;
  - shows the countdown in the tab title, so you can see it from other tabs;
  - **holds your video for you**: if you switch to another tab during the ad, your video waits, paused, when the ad ends, and starts again the moment you come back. The tab title changes to *"▶ Ready"* so you know.

  If YouTube was already playing in the background, for example music, it keeps playing after the ad, so nothing is interrupted.
- **Overlay banners hidden.** Text and banner ads laid over the video are hidden.

The ad itself always plays in full, so ClearBlock doesn't fast-forward ads, modify the YouTube player or unlock paid features.

### 4. Fewer broken video players on other sites

Many websites load ad and tracking scripts their pages depend on, especially video players that wait for a pre-roll ad. For those, ClearBlock swaps the script for a tiny harmless stand-in, so the player thinks the ad is done and starts your video, and the page keeps working. The 30 stand-ins weigh 49 KB in total. Websites see them under a random address that changes, so they can't use them to detect ClearBlock.

### 5. Per-site control

- **Allow this site** turns ClearBlock off on one website, for example to support a site you like or to fix a page that doesn't work. It covers the site's subdomains too.
- **Custom blocklist** blocks every request to a domain you choose, and its subdomains, on every website.
- Your choices always take priority over the built-in lists. Pausing ClearBlock or allowing a site lets everything through there, and a domain you blocked stays blocked everywhere else, even if a list would let it through.

### 6. Live counter and badge

- The toolbar icon shows how many requests were blocked on the page you're viewing.
- The popup and settings page show the total blocked on this device since you installed ClearBlock or last reset the counter.
- Only real blocks are counted. Exceptions that let a request through are not.

### 7. Works next to another ad blocker

Chrome shares one pool of about 300,000 filter rules among all installed extensions. If another blocker already uses most of that pool, ClearBlock still switches on, using the lists that fit, in this order: **Advertising, Annoyances, Tracking**. The popup and settings page tell you which list is off and why. When room frees up, the list comes back on its own the next time you open the popup.

### 8. Light and dark mode

The popup and settings page follow your system's light or dark theme and can be used with the keyboard alone.

---

## Installation

ClearBlock needs **Google Chrome 120 or later**. It is built for Chrome; other Chromium-based browsers that support Manifest V3 extensions may work too.

### Install from a release (recommended)

1. Go to the [latest release](https://github.com/vesam918/clearblock/releases/latest) and download the **`clearblock-chrome-v…zip`** file. If the release has only **Source code (zip)**, download that instead and use the `src` folder inside it in step 6.
2. Unzip it into a folder you'll keep, for example `Documents/ClearBlock`. Chrome loads the extension from this folder, so don't delete it.
3. Open **`chrome://extensions`** in Chrome.
4. Turn on **Developer mode** (top right).
5. Click **Load unpacked**.
6. Select the unzipped folder: the one that contains `manifest.json`.
7. Click the puzzle-piece icon in the toolbar and **pin ClearBlock** so its icon is always visible.
8. Reload any tabs that were already open.

### Updating

To keep your settings, allowlist and counter, update in place: replace the files in the **same folder** with the new version, then click the **reload** icon on the ClearBlock card in `chrome://extensions`. Loading a new version from a different folder installs a separate copy with fresh settings.

### Removing

Open `chrome://extensions` and click **Remove** on the ClearBlock card. This deletes all of its stored settings.

---

## Using ClearBlock

### The popup

Click the ClearBlock icon in the toolbar.

| Part | What it does |
|---|---|
| **Protection switch** | Turns all filtering on or off at once. When it's off, the panel turns grey and reads "Protection paused". |
| **Requests blocked** | The total number of requests blocked on this device. |
| **Current site** | The website in the active tab. |
| **Allow this site / Resume protection here** | Adds the current site to your allowlist, or takes it off, and reloads the page. |
| **⚙ (gear icon)** | Opens the full settings page. |

If a filter list couldn't be switched on (see [Works next to another ad blocker](#7-works-next-to-another-ad-blocker)), a yellow notice above the site card says which one and why.

### The settings page

Open it with the **⚙** in the popup, or right-click the ClearBlock icon and choose **Options**. Changes apply immediately; there's no Save button.

#### Overview

| Control | What it does |
|---|---|
| **Requests blocked on this device** | Your running total. |
| **Reset counter** | Sets the total back to zero. |
| **Export settings** | Downloads `clearblock-settings.json` with your settings, allowlist, custom blocklist and counter, for a backup or for your records. |

#### Protection

| Setting | Default | What it does |
|---|---|---|
| **Master protection** | On | Pauses or resumes all filtering. It's the same switch as in the popup. |
| **Advertising** | On | Blocks ad networks and ad scripts. |
| **Tracking** | On | Blocks analytics and tracking endpoints. |
| **Annoyances** | On | Blocks cookie notices, push prompts, app banners and social widgets. |
| **Calm YouTube ad breaks** | On | Mutes and covers YouTube ads until they can be skipped, and holds your video while you're in another tab. Needs **Advertising** on. |
| **Toolbar badge** | On | Shows the number blocked on the current page on the ClearBlock icon. |

#### Allowed sites

Type a domain, such as `example.com`, and click **Add**. ClearBlock then stays out of the way on that site and its subdomains, including `www.example.com` and `shop.example.com`. Click **Remove** next to a domain to protect it again. You can also paste a full web address; ClearBlock keeps only the domain.

#### Custom blocklist

Type a domain, such as `ads.example.com`, and click **Add**. Every request to that domain and its subdomains is blocked on all websites: pages, frames, scripts, images, fonts, media and connections. Click **Remove** to unblock it.

---

## Common tasks

| I want to… | Do this |
|---|---|
| Support a website I like | Open it, click the ClearBlock icon, click **Allow this site**. |
| Fix a page that looks broken | Click **Allow this site**. If that fixes it, keep it allowed or remove it later in Settings → Allowed sites. |
| Turn ClearBlock off for a moment | Flip the switch in the popup. Flip it again to resume; nothing needs to reload. |
| Answer a cookie banner myself | Pause ClearBlock or allow the site, reload, and make your choice on the banner. |
| Block a site everywhere | Settings → **Custom blocklist** → type the domain → **Add**. |
| Keep cookie notices but block ads | Settings → turn off **Annoyances**. |
| Hide the number on the icon | Settings → turn off **Toolbar badge**. |
| See YouTube ads normally | Settings → turn off **Calm YouTube ad breaks**. |
| Do something else during a YouTube ad | Just switch tabs. Your video waits for you, and the tab title shows *"▶ Ready"* when it's your turn. |
| Back up my settings | Settings → **Export settings**. |

---

## Troubleshooting

**A site asks me to disable my ad blocker.** Click **Allow this site** if you want to support it, or leave ClearBlock on and close the tab.

**A cookie banner keeps coming back, or a site won't load its content.** Some sites require an explicit choice before they work. Pause ClearBlock or allow the site, reload, and answer the banner yourself.

**The popup says a list is off because of another extension.** Another blocker is using most of Chrome's shared filter space. Disable or remove it in `chrome://extensions`, then reopen the ClearBlock popup and the list switches back on. You can also keep both and accept the reduced list.

**The total counter rises in steps instead of live.** When ClearBlock is installed from a packed file, Chrome reports blocked requests in batches. The total catches up each time you open the popup or settings page, and the per-page badge on the icon stays live.

**I see no ClearBlock icon.** Click the puzzle-piece icon in the toolbar and pin ClearBlock.

**Something else is wrong.** In `chrome://extensions`, click the **reload** icon on the ClearBlock card, then reload the page. If the problem stays, please [open an issue](https://github.com/vesam918/clearblock/issues) with the website address and what you expected to happen.

---

## Privacy

- **No accounts, analytics, telemetry or advertising.** ClearBlock has no server and collects nothing.
- **Your settings stay on your device.** Settings, allowed sites, the custom blocklist and the counter live in Chrome's local extension storage.
- **Blocking happens inside Chrome.** ClearBlock hands its rules to Chrome's built-in blocking engine; it doesn't read the content of your requests.
- **One kind of network request.** To recognise new cookie-banner systems, the consent engine refreshes its public rule definitions from GitHub every day or two. These are plain data files, never executed. The request carries no browsing data, but like any web request it shows your IP address to GitHub.
- **Consent preferences can sync.** The consent engine stores its choices (all optional categories off) in Chrome's sync storage, so if you use Chrome sync they follow you to your other devices.

Read the full [privacy policy](PRIVACY.md).

### Permissions

| Permission | Why ClearBlock needs it |
|---|---|
| `declarativeNetRequest` | To block ads, trackers and annoyances with Chrome's built-in engine. |
| `declarativeNetRequestFeedback` | To count blocked requests for the badge and the counter, locally. |
| `storage` | To remember your settings, lists and counter on your device. |
| `tabs` | To know which site you're on, reload it after you allow it, and reset the per-page badge. |
| Access to all websites | Filtering and cookie banners appear on any site, often inside embedded frames. |

---

## Known limitations

- **YouTube video ads.** YouTube serves many video ads from the same servers as the videos themselves, so they can't be blocked without breaking playback. ClearBlock skips them as soon as YouTube allows and makes the rest a calm, muted break; ads YouTube marks as unskippable still play in full.
- **Hidden consent walls.** When a banner offers no way to refuse and ClearBlock hides it, some sites keep parts of the page unavailable until you make a choice yourself.

---

## For developers

Requires Node.js 22 or later.

```bash
npm ci            # install tools
npm test          # run the test suite
npm run lint      # check code style
npm run validate  # check the manifest and filter lists
npm run build     # copy the extension to dist/
npm run package   # build a release zip in release/
npm run check     # lint, test, validate and build in one go
```

To try your changes, run `npm run build` and load the `dist/` folder with **Load unpacked**.

### Project layout

| Path | Contents |
|---|---|
| `src/manifest.json` | Extension manifest (Manifest V3) |
| `src/background.js` | Background service worker: settings, filter lists, allow and block rules, counter |
| `src/core.js` | Shared helpers: domain checks, rule building, filter-list planning |
| `src/popup.*`, `src/options.*`, `src/ui.js` | Popup and settings page |
| `src/consent-o-matic/` | Consent engine for known banner systems |
| `src/consent-heuristics.js`, `src/consent-fallback.js` | Fallback for other consent banners |
| `src/focus-fastpath.js` | Site-specific consent handling |
| `src/youtube.js` | YouTube page-ad removal, automatic skipping and calm ad breaks |
| `src/web-accessible-resources/` | Stand-in scripts and media used by redirect rules |
| `src/rules/` | Packaged filter lists |
| `tests/` | Automated tests |
| `scripts/` | Validation, build and packaging scripts |

See [CONTRIBUTING.md](CONTRIBUTING.md) to contribute and [SECURITY.md](SECURITY.md) to report a security issue.

---

## License

ClearBlock is free and open-source software under the [GPL-3.0](LICENSE) licence. Third-party components and their licences are listed in [NOTICE](NOTICE).
