// Ad blocks YouTube draws on the page around the player: feed, search,
// sidebar and banner ads. Safe to remove.
const PAGE_AD_SELECTORS = [
  "ytd-display-ad-renderer",
  "ytd-promoted-sparkles-web-renderer",
  "ytd-promoted-video-renderer",
  "ytd-in-feed-ad-layout-renderer",
  "ytd-ad-slot-renderer",
  "ytd-player-legacy-desktop-watch-ads-renderer",
  "ytm-promoted-sparkles-web-renderer",
  ".ytd-banner-promo-renderer",
];

// Inside the player, nothing is removed: the ad area holds the Skip button
// and countdown, and deleting it leaves ads playing with no way to skip.
// Only the text/banner overlay that can sit over the video is hidden.
const PLAYER_OVERLAY_CSS = `
  .ytp-ad-overlay-container,
  .ytp-ad-overlay-slot { display: none !important; }
`;

// YouTube's own Skip button, across the designs it has used. ClearBlock
// clicks it once YouTube shows it, exactly as the viewer would.
const SKIP_SELECTORS = [
  ".ytp-skip-ad-button",
  ".ytp-ad-skip-button",
  ".ytp-ad-skip-button-modern",
  ".ytp-ad-skip-button-slot button",
  ".ytp-ad-skip-button-container button",
  "button[class*='skip-ad' i]",
  "button[class*='ad-skip' i]",
];

let protectionEnabled = true;
let advertisingEnabled = true;
let skipTimer;
let overlayStyle;

const active = () => protectionEnabled && advertisingEnabled;

function removePageAds(root = document) {
  if (!active()) return;
  for (const selector of PAGE_AD_SELECTORS) {
    root.querySelectorAll?.(selector).forEach((element) => element.remove());
  }
}

function isClickable(element) {
  if (!(element instanceof HTMLElement) || element.disabled) return false;
  const style = getComputedStyle(element);
  const rect = element.getBoundingClientRect();
  return style.display !== "none" && style.visibility !== "hidden" && Number(style.opacity) > 0 && rect.width > 0 && rect.height > 0;
}

function skipIfPossible() {
  if (!active()) return;
  const player = document.querySelector(".html5-video-player.ad-showing");
  if (!player) return;
  for (const selector of SKIP_SELECTORS) {
    const button = [...player.querySelectorAll(selector)].find(isClickable);
    if (button) {
      button.click();
      return;
    }
  }
}

function setOverlayHidden(hidden) {
  if (hidden && !overlayStyle) {
    overlayStyle = document.createElement("style");
    overlayStyle.dataset.clearblock = "youtube";
    overlayStyle.textContent = PLAYER_OVERLAY_CSS;
    (document.head || document.documentElement).append(overlayStyle);
  } else if (!hidden && overlayStyle) {
    overlayStyle.remove();
    overlayStyle = undefined;
  }
}

const observer = new MutationObserver((records) => {
  for (const record of records) {
    for (const node of record.addedNodes) {
      if (node.nodeType !== Node.ELEMENT_NODE) continue;
      if (PAGE_AD_SELECTORS.some((selector) => node.matches?.(selector))) node.remove();
      else removePageAds(node);
    }
  }
});

function start() {
  removePageAds();
  setOverlayHidden(true);
  observer.observe(document.documentElement, { childList: true, subtree: true });
  // A cheap check: it only looks for a player that is showing an ad.
  skipTimer ??= setInterval(skipIfPossible, 250);
}

function stop() {
  observer.disconnect();
  setOverlayHidden(false);
  clearInterval(skipTimer);
  skipTimer = undefined;
}

function applySettings(settings = {}) {
  protectionEnabled = settings.enabled !== false;
  advertisingEnabled = settings.blockAds !== false;
  if (active()) start();
  else stop();
}

chrome.storage.local.get("settings", ({ settings = {} }) => applySettings(settings));

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local" || !changes.settings) return;
  applySettings(changes.settings.newValue || {});
});
