export const DEFAULT_SETTINGS = Object.freeze({
  enabled: true,
  blockAds: true,
  blockTrackers: true,
  blockAnnoyances: true,
  showBadge: true,
  youtubeAdBreak: true,
  youtubeCompatibility: false,
});

// The bundled lists use priorities up to ~1.1 million for their "important"
// rules. User choices must outrank all of them: pause > allowlist > custom block.
export const PRIORITIES = Object.freeze({
  pause: 30_000_000,
  allow: 20_000_000,
  customBlock: 10_000_000,
});

const DOMAIN_PATTERN = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;

export function normalizeDomain(value) {
  if (typeof value !== "string") return null;
  const candidate = value.trim().toLowerCase();
  if (!candidate || /\s/.test(candidate)) return null;

  try {
    const url = new URL(candidate.includes("://") ? candidate : `https://${candidate}`);
    if (!/^https?:$/.test(url.protocol)) return null;
    const hostname = url.hostname.replace(/^www\./, "").replace(/\.$/, "");
    return DOMAIN_PATTERN.test(hostname) ? hostname : null;
  } catch {
    return null;
  }
}

export function sanitizeSettings(value = {}) {
  return Object.fromEntries(
    Object.entries(DEFAULT_SETTINGS).map(([key, fallback]) => [
      key,
      typeof value[key] === "boolean" ? value[key] : fallback,
    ]),
  );
}

export function nextRuleId(rules, minimum, maximum) {
  const used = new Set(rules.map(({ id }) => id));
  for (let id = minimum; id <= maximum; id += 1) {
    if (!used.has(id)) return id;
  }
  throw new Error("No dynamic rule IDs are available in this range.");
}

export function buildAllowRule(domain, id) {
  return {
    id,
    priority: PRIORITIES.allow,
    action: { type: "allowAllRequests" },
    condition: {
      requestDomains: [domain],
      resourceTypes: ["main_frame"],
    },
  };
}

export function buildCustomBlockRule(domain, id) {
  return {
    id,
    priority: PRIORITIES.customBlock,
    action: { type: "block" },
    condition: {
      requestDomains: [domain],
      resourceTypes: [
        "main_frame",
        "sub_frame",
        "stylesheet",
        "script",
        "image",
        "font",
        "object",
        "xmlhttprequest",
        "ping",
        "media",
        "websocket",
        "other",
      ],
    },
  };
}

export function buildPauseRule(id) {
  return {
    id,
    priority: PRIORITIES.pause,
    action: { type: "allowAllRequests" },
    condition: { urlFilter: "http", resourceTypes: ["main_frame"] },
  };
}

/**
 * Chrome shares one pool of static filtering rules between all installed
 * extensions. When another blocker already uses most of it, enabling every
 * ClearBlock list at once fails. This picks the wanted lists that still fit,
 * in priority order, so protection stays on with as many lists as possible.
 *
 * @param {string[]} wanted rulesets the user turned on, in priority order
 * @param {string[]} currentlyEnabled rulesets Chrome reports as enabled now
 * @param {number} available Chrome's getAvailableStaticRuleCount()
 * @param {Record<string, number>} counts rule count per ruleset
 */
export function planRulesets(wanted, currentlyEnabled, available, counts) {
  let budget = Math.max(0, Number(available) || 0);
  for (const id of currentlyEnabled) budget += counts[id] || 0;
  const enable = [];
  const skipped = [];
  for (const id of wanted) {
    const size = counts[id] || 0;
    if (size <= budget) {
      enable.push(id);
      budget -= size;
    } else {
      skipped.push(id);
    }
  }
  return { enable, skipped };
}

export function isSiteAllowed(hostname, allowlist) {
  if (typeof hostname !== "string" || !Array.isArray(allowlist)) return false;
  const host = hostname.toLowerCase().replace(/^www\./, "").replace(/\.$/, "");
  return allowlist.some((domain) => host === domain || host.endsWith(`.${domain}`));
}

export function getYoutubeAdAction(settings) {
  const normalized = sanitizeSettings(settings);
  return normalized.enabled && normalized.blockAds ? "block" : "allow";
}
