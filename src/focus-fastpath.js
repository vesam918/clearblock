(() => {
  "use strict";

  const blockerSelector = [
    "#notice.message.type-modal",
    "#notice.type-modal",
    "[id^='sp_message_container_']",
    "[id*='sp_message_container' i]",
    "[class*='sp_message_container' i]",
  ].join(",");

  function isFocusContext(url, referrer) {
    const hosts = [url, referrer].map((value) => {
      try { return new URL(value).hostname.toLowerCase(); } catch { return ""; }
    });
    return hosts.some((host) => host === "focus.de" || host.endsWith(".focus.de"));
  }

  globalThis.ClearBlockFocusFastPath = { blockerSelector, isFocusContext };
  if (typeof document === "undefined" || !isFocusContext(location.href, document.referrer)) return;

  const disable = (element) => {
    if (!(element instanceof HTMLElement)) return;
    element.style.setProperty("display", "none", "important");
    element.style.setProperty("visibility", "hidden", "important");
    element.style.setProperty("pointer-events", "none", "important");
    element.setAttribute("aria-hidden", "true");
    element.setAttribute("inert", "");
    element.setAttribute("data-clearblock-focus-disabled", "true");
  };

  const unlock = () => {
    for (const element of [document.documentElement, document.body].filter(Boolean)) {
      element.style.setProperty("overflow", "auto", "important");
      element.style.setProperty("position", "static", "important");
      element.style.removeProperty("height");
      element.style.removeProperty("max-height");
    }
    document.querySelectorAll(".sp_message_dimmer, [class*='sp_message_dimmer' i], [id*='sp_message_dimmer' i]").forEach(disable);
  };

  const clear = () => {
    document.querySelectorAll(blockerSelector).forEach(disable);
    unlock();
  };

  clear();
  const observer = new MutationObserver(clear);
  observer.observe(document.documentElement, { childList: true, subtree: true });
  addEventListener("pageshow", clear);
  addEventListener("load", clear);
  setTimeout(clear, 50);
  setTimeout(clear, 250);
  setTimeout(clear, 1000);
  setTimeout(() => observer.disconnect(), 15000);
})();
