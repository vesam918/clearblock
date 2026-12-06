(() => {
  const helpers = globalThis.ClearBlockConsent;
  if (!helpers || document.contentType !== "text/html") return;

  const processed = new WeakSet();
  const hidden = new WeakSet();
  let scanTimer;
  let startedAt = Date.now();

  const visible = (element) => {
    const style = getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    return style.display !== "none" && style.visibility !== "hidden" && Number(style.opacity) > 0 && rect.width > 40 && rect.height > 20;
  };

  const controls = (root) => [...root.querySelectorAll("button, [role='button'], input[type='button'], input[type='submit'], a")]
    .filter(visible);

  const controlText = (element) => element.value || element.innerText || element.textContent || element.getAttribute("aria-label") || "";

  function safeClick(root, type) {
    const candidate = controls(root).find((element) => helpers.classifyConsentText(controlText(element)) === type);
    if (!candidate) return false;
    candidate.click();
    return true;
  }

  function isBlocking(element) {
    const style = getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    const viewportCoverage = (rect.width * rect.height) / Math.max(1, innerWidth * innerHeight);
    const locksScroll = [document.documentElement, document.body].some((node) => {
      if (!node) return false;
      const overflow = getComputedStyle(node).overflowY;
      return overflow === "hidden" || overflow === "clip";
    });
    return (style.position === "fixed" && viewportCoverage > 0.18) || locksScroll;
  }

  function unlockPage() {
    for (const node of [document.documentElement, document.body]) {
      if (!node) continue;
      node.style.setProperty("overflow", "auto", "important");
      node.style.setProperty("overflow-y", "auto", "important");
      if (getComputedStyle(node).position === "fixed") node.style.setProperty("position", "static", "important");
    }
  }

  function hideOverlay(element) {
    element.style.setProperty("display", "none", "important");
    element.style.setProperty("visibility", "hidden", "important");
    element.setAttribute("data-clearblock-consent-hidden", "true");
    hidden.add(element);
    unlockPage();
  }

  function inspect(element) {
    if (!(element instanceof HTMLElement) || processed.has(element) || !visible(element)) return;
    const text = (element.innerText || element.textContent || "").slice(0, 5000);
    const sourcepointContainer = element.matches("[id^='sp_message_container_'], [id*='sp_message_container' i], [class*='sp_message_container' i]");
    const isConsent = helpers.isLikelyConsentOverlay(text) || sourcepointContainer;
    if (!isConsent) return;
    processed.add(element);

    if (safeClick(element, "reject")) return;
    const hasSettings = controls(element).some((control) => helpers.classifyConsentText(controlText(control)) === "settings");
    if (hasSettings && safeClick(element, "settings")) {
      setTimeout(() => {
        if (!safeClick(element, "reject") && isBlocking(element)) hideOverlay(element);
      }, 700);
      return;
    }

    if (helpers.shouldUseFallback({ isConsent: true, isBlocking: isBlocking(element), hasSafeAction: false })) {
      hideOverlay(element);
    }
  }

  function scan() {
    scanTimer = undefined;
    const candidates = document.querySelectorAll([
      "[role='dialog']",
      "[aria-modal='true']",
      "dialog",
      "[class*='consent' i]",
      "[id*='consent' i]",
      "[class*='cookie' i]",
      "[id*='cookie' i]",
      "[class*='privacy' i]",
      "[id*='privacy' i]",
      "[class*='cmp' i]",
      "[id*='cmp' i]",
      "[class*='sp_message' i]",
      "[id*='sp_message' i]",
    ].join(","));
    const expanded = new Set(candidates);
    candidates.forEach((candidate) => {
      const container = candidate.closest?.("[role='dialog'], [aria-modal='true'], [class*='sp_message_container' i], [id*='sp_message_container' i]");
      if (container) expanded.add(container);
    });
    expanded.forEach(inspect);
  }

  function scheduleScan() {
    if (!scanTimer) scanTimer = setTimeout(scan, 120);
  }

  const observer = new MutationObserver(scheduleScan);

  function start() {
    startedAt = Date.now();
    observer.observe(document.documentElement, { childList: true, subtree: true });
    addEventListener("pageshow", scheduleScan);
    addEventListener("load", scheduleScan);
    scheduleScan();

    setTimeout(() => {
      if (Date.now() - startedAt >= 20_000 && hidden.size === 0) observer.disconnect();
    }, 21_000);
  }

  // The site the user sees: for embedded consent frames, that is the top page.
  function topHostname() {
    const ancestors = location.ancestorOrigins;
    try {
      if (ancestors?.length) return new URL(ancestors[ancestors.length - 1]).hostname;
    } catch {
      // Fall back to this frame's host.
    }
    return location.hostname;
  }

  // Respect the master switch and the per-site allowlist.
  try {
    chrome.storage.local.get(["settings", "allowlist"], ({ settings = {}, allowlist = [] } = {}) => {
      if (chrome.runtime.lastError) return start();
      if (settings.enabled === false) return;
      if (helpers.isSiteAllowed?.(topHostname(), allowlist)) return;
      start();
    });
  } catch {
    start();
  }
})();
