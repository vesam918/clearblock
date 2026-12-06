import { sendRuntimeMessage } from "./ui-message.mjs";

export const api = {
  async send(message) {
    const response = await sendRuntimeMessage(chrome.runtime, message);
    if (response?.error) throw new Error(response.error);
    return response;
  },
  async state() {
    return this.send({ type: "GET_STATE" });
  },
  async settings(settings) {
    return this.send({ type: "SET_SETTINGS", settings });
  },
  async domain(domain, kind, enabled) {
    return this.send({ type: "SET_DOMAIN", domain, kind, enabled });
  },
};

export function escapeHtml(value) {
  const node = document.createElement("span");
  node.textContent = value;
  return node.innerHTML;
}

let announceTimer;
export function announce(message, isError = false) {
  const status = document.querySelector("#status");
  if (!status) return;
  status.textContent = message;
  status.classList.toggle("error", isError);
  window.clearTimeout(announceTimer);
  announceTimer = window.setTimeout(() => { status.textContent = ""; }, isError ? 6000 : 2500);
}

export async function currentDomain() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  try {
    const url = new URL(tab.url);
    return /^https?:$/.test(url.protocol) ? url.hostname.replace(/^www\./, "") : null;
  } catch {
    return null;
  }
}

const LIST_NAMES = { ads: "Advertising", trackers: "Tracking", annoyances: "Annoyances" };

/** Explains filter lists Chrome could not turn on, or hides the notice. */
export function renderRulesetWarning(state) {
  const warning = document.querySelector("#warning");
  if (!warning) return;
  const skipped = state?.settings?.enabled ? state.rulesetStatus?.skipped || [] : [];
  warning.hidden = skipped.length === 0;
  if (skipped.length === 0) return;
  const names = skipped.map((id) => LIST_NAMES[id] || id).join(" and ");
  warning.textContent = `${names} filtering is off: Chrome's shared filter limit is used up by another extension (probably another ad blocker). Disable that extension, then reopen this window to turn it back on.`;
}
