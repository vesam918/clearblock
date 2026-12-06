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
let adBreakEnabled = true;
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

// --- Calm ad break ---------------------------------------------------------
// While YouTube plays an ad, ClearBlock mutes it and lays a calm screen over
// it. The ad itself keeps playing untouched. If you switch tabs, your video
// waits paused when the ad ends, and starts again when you come back.
const AD_BREAK_CSS = `
  .clearblock-adbreak { position: absolute; inset: 0; z-index: 30; pointer-events: none;
    display: flex; align-items: center; justify-content: center; text-align: center;
    background: rgba(12, 12, 20, .92); color: #fff; font: 500 16px/1.5 Roboto, Arial, sans-serif; }
  .clearblock-adbreak strong { display: block; font-size: 22px; margin-bottom: 6px; }
  .clearblock-adbreak small { display: block; opacity: .7; margin-top: 10px; font-size: 13px; }
`;
const adBreak = { inAd: false, savedMuted: false, held: false, visibleAtStart: true, cover: null, player: null, video: null, title: "" };
let playerObserver;

const formatTime = (seconds) => {
  const s = Math.max(0, Math.ceil(seconds || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

function baseTitle() {
  return document.title.replace(/^(?:🔇 Ad · \d+:\d{2} · |▶ Ready · )/, "");
}

function showCover(player) {
  if (adBreak.cover?.isConnected) return;
  adBreak.cover = document.createElement("div");
  adBreak.cover.className = "clearblock-adbreak";
  adBreak.cover.setAttribute("role", "status");
  player.append(adBreak.cover);
}

function updateAdBreak() {
  const { video, cover } = adBreak;
  if (!video) return;
  video.muted = true; // the next ad in a break can reset it
  const remaining = formatTime(video.duration - video.currentTime);
  if (cover) {
    cover.innerHTML = "";
    const title = document.createElement("strong");
    title.textContent = "Ad break · muted";
    const line = document.createTextNode(`Your video continues in ${remaining}`);
    const hint = document.createElement("small");
    hint.textContent = "Feel free to switch tabs: your video will wait for you.";
    cover.append(title, line, hint);
  }
  document.title = `🔇 Ad · ${remaining} · ${baseTitle()}`;
}

function startAdBreak(player, video) {
  adBreak.inAd = true;
  adBreak.player = player;
  adBreak.video = video;
  adBreak.savedMuted = video.muted;
  adBreak.held = false;
  adBreak.visibleAtStart = !document.hidden;
  showCover(player);
  updateAdBreak();
}

function endAdBreak() {
  const { video } = adBreak;
  adBreak.inAd = false;
  adBreak.cover?.remove();
  adBreak.cover = null;
  if (video) video.muted = adBreak.savedMuted;
  // Hold the video only if you left the tab during the ad. A tab that was
  // already in the background (music, podcasts) keeps playing.
  if (document.hidden && adBreak.visibleAtStart && video) {
    video.pause();
    adBreak.held = true;
    document.title = `▶ Ready · ${baseTitle()}`;
  } else {
    document.title = baseTitle();
  }
}

function checkAdBreak() {
  const player = document.querySelector(".html5-video-player");
  const video = player?.querySelector("video");
  if (player && player !== adBreak.player) watchPlayer(player);
  const adShowing = Boolean(player?.classList.contains("ad-showing"));
  if (!active() || !adBreakEnabled) {
    if (adBreak.inAd) endAdBreak();
    return;
  }
  if (adShowing && video && !adBreak.inAd) startAdBreak(player, video);
  else if (adShowing && adBreak.inAd) updateAdBreak();
  else if (!adShowing && adBreak.inAd) endAdBreak();
}

// Reacts the moment YouTube switches between ad and video, even in a
// background tab where timers are slowed down.
function watchPlayer(player) {
  playerObserver?.disconnect();
  adBreak.player = player;
  playerObserver = new MutationObserver(() => {
    checkAdBreak();
    skipIfPossible();
  });
  playerObserver.observe(player, { attributes: true, attributeFilter: ["class"] });
}

document.addEventListener("visibilitychange", () => {
  if (document.hidden || !adBreak.held) return;
  adBreak.held = false;
  document.title = baseTitle();
  void adBreak.video?.play().catch(() => {});
});

function setOverlayHidden(hidden) {
  if (hidden && !overlayStyle) {
    overlayStyle = document.createElement("style");
    overlayStyle.dataset.clearblock = "youtube";
    overlayStyle.textContent = PLAYER_OVERLAY_CSS + AD_BREAK_CSS;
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
  skipTimer ??= setInterval(() => {
    skipIfPossible();
    checkAdBreak();
  }, 250);
}

function stop() {
  observer.disconnect();
  playerObserver?.disconnect();
  adBreak.player = null;
  if (adBreak.inAd) endAdBreak();
  setOverlayHidden(false);
  clearInterval(skipTimer);
  skipTimer = undefined;
}

function applySettings(settings = {}) {
  protectionEnabled = settings.enabled !== false;
  advertisingEnabled = settings.blockAds !== false;
  adBreakEnabled = settings.youtubeAdBreak !== false;
  if (active()) start();
  else stop();
}

chrome.storage.local.get("settings", ({ settings = {} }) => applySettings(settings));

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local" || !changes.settings) return;
  applySettings(changes.settings.newValue || {});
});
