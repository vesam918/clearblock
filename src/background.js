// Consent-O-Matic's service code is a plain script; importing it statically
// runs it before ClearBlock's own listeners. (Dynamic import() is forbidden in
// service workers, which is what kept ClearBlock 1.3.0 from ever starting.)
import "./consent-o-matic/service.js";
import {
  buildAllowRule,
  buildCustomBlockRule,
  buildPauseRule,
  nextRuleId,
  normalizeDomain,
  planRulesets,
  sanitizeSettings,
} from "./core.js";

const SETTINGS_KEY = "settings";
const STATS_KEY = "stats";
const ALLOWLIST_KEY = "allowlist";
const CUSTOM_BLOCKLIST_KEY = "customBlocklist";
const RULESET_STATUS_KEY = "rulesetStatus";
const MATCHED_CURSOR_KEY = "matchedCursor";
// Priority order: when Chrome's shared rule pool is short, earlier lists win.
const RULESETS = [
  ["blockAds", "ads"],
  ["blockAnnoyances", "annoyances"],
  ["blockTrackers", "trackers"],
];
const ALL_RULESET_IDS = RULESETS.map(([, id]) => id);
const ALLOW_RANGE = [1_000_001, 1_999_999];
const BLOCK_RANGE = [2_000_001, 2_999_999];
const PAUSE_RULE_ID = 3_000_001;
const YOUTUBE_COMPATIBILITY_RULE_IDS = [3_100_001, 3_100_002];
const dnr = chrome.declarativeNetRequest;
// onRuleMatchedDebug only exists for unpacked (developer mode) installs.
// Chrome Web Store / .crx installs must not touch it, or the worker crashes.
const HAS_DEBUG_FEEDBACK = Boolean(dnr.onRuleMatchedDebug);

// Every state change runs through one queue, so startup, the popup and the
// options page can't race each other (e.g. adding the pause rule twice).
let queue = Promise.resolve();
function serialized(task) {
  const run = queue.then(task, task);
  queue = run.catch(() => {});
  return run;
}

let rulesetInfoPromise;
function getRulesetInfo() {
  rulesetInfoPromise ??= fetch(chrome.runtime.getURL("rules/ruleset-info.json"))
    .then((response) => response.json())
    .then((info) => ({
      counts: Object.fromEntries(Object.entries(info).map(([id, value]) => [id, value.total])),
      nonBlocking: Object.fromEntries(Object.entries(info).map(([id, value]) => [id, new Set(value.nonBlockingIds)])),
    }));
  return rulesetInfoPromise;
}

async function getState() {
  const stored = await chrome.storage.local.get([
    SETTINGS_KEY,
    STATS_KEY,
    ALLOWLIST_KEY,
    CUSTOM_BLOCKLIST_KEY,
    RULESET_STATUS_KEY,
  ]);
  return {
    settings: sanitizeSettings(stored[SETTINGS_KEY]),
    stats: { total: 0, ...(stored[STATS_KEY] || {}) },
    allowlist: Array.isArray(stored[ALLOWLIST_KEY]) ? stored[ALLOWLIST_KEY] : [],
    customBlocklist: Array.isArray(stored[CUSTOM_BLOCKLIST_KEY])
      ? stored[CUSTOM_BLOCKLIST_KEY]
      : [],
    rulesetStatus: { skipped: [], ...(stored[RULESET_STATUS_KEY] || {}) },
  };
}

/** Enables the wanted filter lists, falling back to the ones that fit. */
async function syncRulesets(settings) {
  const wanted = RULESETS.filter(([key]) => settings[key]).map(([, id]) => id);
  const unwanted = ALL_RULESET_IDS.filter((id) => !wanted.includes(id));
  const current = await dnr.getEnabledRulesets();
  const alreadyCorrect = wanted.every((id) => current.includes(id)) && unwanted.every((id) => !current.includes(id));
  if (alreadyCorrect) return { skipped: [] };

  try {
    await dnr.updateEnabledRulesets({ enableRulesetIds: wanted, disableRulesetIds: unwanted });
    return { skipped: [] };
  } catch (error) {
    console.warn("ClearBlock: could not enable every filter list, retrying with what fits.", error);
  }

  const { counts } = await getRulesetInfo();
  const available = await dnr.getAvailableStaticRuleCount();
  const ours = (await dnr.getEnabledRulesets()).filter((id) => ALL_RULESET_IDS.includes(id));
  const plan = planRulesets(wanted, ours, available, counts);
  try {
    await dnr.updateEnabledRulesets({
      enableRulesetIds: plan.enable,
      disableRulesetIds: ALL_RULESET_IDS.filter((id) => !plan.enable.includes(id)),
    });
  } catch (error) {
    console.warn("ClearBlock: reduced filter list set also failed.", error);
  }
  const enabledNow = await dnr.getEnabledRulesets();
  return { skipped: wanted.filter((id) => !enabledNow.includes(id)) };
}

async function syncBadgeMode(settings) {
  if (HAS_DEBUG_FEEDBACK || !dnr.setExtensionActionOptions) return;
  await dnr.setExtensionActionOptions({
    displayActionCountAsBadgeText: settings.enabled && settings.showBadge,
  });
}

async function applySettings(settings) {
  const normalized = sanitizeSettings(settings);

  // The pause switch is a single dynamic rule. It is applied first and does
  // not depend on the filter lists, so turning protection on or off always works.
  const dynamicRules = await dnr.getDynamicRules();
  const managedRuleIds = [PAUSE_RULE_ID, ...YOUTUBE_COMPATIBILITY_RULE_IDS];
  await dnr.updateDynamicRules({
    removeRuleIds: dynamicRules.filter(({ id }) => managedRuleIds.includes(id)).map(({ id }) => id),
    addRules: normalized.enabled ? [] : [buildPauseRule(PAUSE_RULE_ID)],
  });
  await chrome.storage.local.set({ [SETTINGS_KEY]: normalized });

  let rulesetStatus;
  try {
    rulesetStatus = { ...(await syncRulesets(normalized)), checkedAt: Date.now() };
  } catch (error) {
    console.warn("ClearBlock: filter list sync failed.", error);
    rulesetStatus = { skipped: [], error: error.message, checkedAt: Date.now() };
  }
  await chrome.storage.local.set({ [RULESET_STATUS_KEY]: rulesetStatus });
  try {
    await syncBadgeMode(normalized);
    if (!normalized.enabled || !normalized.showBadge) await chrome.action.setBadgeText({ text: "" });
  } catch (error) {
    console.warn("ClearBlock: badge update failed.", error);
  }
  return normalized;
}

async function replaceDomainRule(domainValue, kind, shouldAdd) {
  const domain = normalizeDomain(domainValue);
  if (!domain) throw new Error("Enter a valid public domain.");
  const state = await getState();
  const key = kind === "allow" ? ALLOWLIST_KEY : CUSTOM_BLOCKLIST_KEY;
  const range = kind === "allow" ? ALLOW_RANGE : BLOCK_RANGE;
  const list = kind === "allow" ? state.allowlist : state.customBlocklist;
  const rules = await dnr.getDynamicRules();
  const matchingRules = rules.filter((rule) => rule.id >= range[0] && rule.id <= range[1] && rule.condition.requestDomains?.includes(domain));
  const nextList = shouldAdd
    ? [...new Set([...list, domain])].sort()
    : list.filter((item) => item !== domain);
  const addRules = [];
  if (shouldAdd && matchingRules.length === 0) {
    const id = nextRuleId(rules, ...range);
    addRules.push(kind === "allow" ? buildAllowRule(domain, id) : buildCustomBlockRule(domain, id));
  }
  await dnr.updateDynamicRules({
    removeRuleIds: shouldAdd ? [] : matchingRules.map(({ id }) => id),
    addRules,
  });
  await chrome.storage.local.set({ [key]: nextList });
  return nextList;
}

async function resetStats() {
  const stats = { total: 0 };
  await chrome.storage.local.set({ [STATS_KEY]: stats, [MATCHED_CURSOR_KEY]: Date.now() });
  await chrome.action.setBadgeText({ text: "" });
  return stats;
}

async function isBlockingMatch(rule) {
  if (rule.rulesetId === "_dynamic") return rule.ruleId >= BLOCK_RANGE[0] && rule.ruleId <= BLOCK_RANGE[1];
  const { nonBlocking } = await getRulesetInfo();
  return !nonBlocking[rule.rulesetId]?.has(rule.ruleId);
}

async function addToTotal(count) {
  if (count <= 0) return;
  const state = await getState();
  await chrome.storage.local.set({ [STATS_KEY]: { total: state.stats.total + count } });
}

/**
 * Store installs have no live match events. Catch the total up from Chrome's
 * recent match log (kept for about five minutes) whenever the popup or
 * options page asks for state.
 */
async function catchUpMatchedRules() {
  if (HAS_DEBUG_FEEDBACK || !dnr.getMatchedRules) return;
  const state = await getState();
  if (!state.settings.enabled) return;
  const stored = await chrome.storage.local.get(MATCHED_CURSOR_KEY);
  const cursor = Number(stored[MATCHED_CURSOR_KEY]) || 0;
  let matches;
  try {
    ({ rulesMatchedInfo: matches } = await dnr.getMatchedRules({ minTimeStamp: cursor + 1 }));
  } catch (error) {
    console.warn("ClearBlock: matched-rule lookup skipped.", error.message);
    return;
  }
  let count = 0;
  let latest = cursor;
  for (const match of matches) {
    latest = Math.max(latest, match.timeStamp);
    if (await isBlockingMatch(match.rule)) count += 1;
  }
  await chrome.storage.local.set({ [MATCHED_CURSOR_KEY]: latest });
  await addToTotal(count);
}

/** Rebuilds allowlist / custom-block rules saved by older versions with low priorities. */
async function migrateDomainRules() {
  const rules = await dnr.getDynamicRules();
  const stale = rules.filter((rule) => {
    const domain = rule.condition.requestDomains?.[0];
    if (!domain) return false;
    if (rule.id >= ALLOW_RANGE[0] && rule.id <= ALLOW_RANGE[1]) return rule.priority !== buildAllowRule(domain, rule.id).priority;
    if (rule.id >= BLOCK_RANGE[0] && rule.id <= BLOCK_RANGE[1]) return rule.priority !== buildCustomBlockRule(domain, rule.id).priority;
    return false;
  });
  if (stale.length === 0) return;
  await dnr.updateDynamicRules({
    removeRuleIds: stale.map(({ id }) => id),
    addRules: stale.map((rule) => {
      const domain = rule.condition.requestDomains[0];
      return rule.id <= ALLOW_RANGE[1] ? buildAllowRule(domain, rule.id) : buildCustomBlockRule(domain, rule.id);
    }),
  });
}

async function initialize() {
  try {
    await migrateDomainRules();
  } catch (error) {
    console.warn("ClearBlock: rule migration failed.", error);
  }
  const state = await getState();
  await chrome.storage.local.set({
    [SETTINGS_KEY]: state.settings,
    [STATS_KEY]: state.stats,
    [ALLOWLIST_KEY]: state.allowlist,
    [CUSTOM_BLOCKLIST_KEY]: state.customBlocklist,
  });
  await applySettings(state.settings);
}

const pendingMatches = new Map();
let statsFlushTimer;

async function flushMatches() {
  statsFlushTimer = undefined;
  const matches = [...pendingMatches.entries()];
  pendingMatches.clear();
  if (matches.length === 0) return;

  const state = await getState();
  if (!state.settings.enabled) return;
  await addToTotal(matches.reduce((sum, [, count]) => sum + count, 0));
  if (state.settings.showBadge) {
    await chrome.action.setBadgeBackgroundColor({ color: "#6D5EF7" });
    await Promise.all(matches.filter(([tabId]) => tabId >= 0).map(([tabId, count]) =>
      chrome.action.setBadgeText({ tabId, text: count > 999 ? "999+" : String(count) }).catch(() => {}),
    ));
  }
}

const tabCounts = new Map();

if (HAS_DEBUG_FEEDBACK) {
  dnr.onRuleMatchedDebug.addListener((info) => {
    void isBlockingMatch(info.rule).then((blocking) => {
      if (!blocking) return;
      tabCounts.set(info.tabId, (tabCounts.get(info.tabId) || 0) + 1);
      pendingMatches.set(info.tabId, tabCounts.get(info.tabId));
      if (!statsFlushTimer) {
        statsFlushTimer = setTimeout(() => void serialized(flushMatches).catch(() => {}), 250);
      }
    });
  });
}

chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (changeInfo.status === "loading" && HAS_DEBUG_FEEDBACK) {
    tabCounts.delete(tabId);
    pendingMatches.delete(tabId);
    void chrome.action.setBadgeText({ tabId, text: "" }).catch(() => {});
  }
});
chrome.tabs.onRemoved.addListener((tabId) => {
  tabCounts.delete(tabId);
  pendingMatches.delete(tabId);
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  // String messages belong to the bundled Consent-O-Matic engine.
  if (typeof message === "string") return false;
  const respond = async () => {
    switch (message?.type) {
      case "GET_STATE":
        return serialized(async () => {
          await catchUpMatchedRules();
          const state = await getState();
          // Retry lists that didn't fit earlier: another blocker may be gone now.
          if (state.settings.enabled && state.rulesetStatus.skipped.length > 0) {
            await applySettings(state.settings);
            return getState();
          }
          return state;
        });
      case "SET_SETTINGS":
        return serialized(async () => ({ settings: await applySettings(message.settings), ...(await getState()) }));
      case "SET_DOMAIN":
        return serialized(async () => ({ list: await replaceDomainRule(message.domain, message.kind, message.enabled) }));
      case "RESET_STATS":
        return serialized(async () => ({ stats: await resetStats() }));
      default:
        throw new Error("Unknown ClearBlock request.");
    }
  };
  respond().then(sendResponse).catch((error) => sendResponse({ error: error.message }));
  return true;
});

void serialized(initialize).catch((error) => console.error("ClearBlock: startup failed.", error));
