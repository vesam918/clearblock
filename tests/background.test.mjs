import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { isSiteAllowed, planRulesets } from "../src/core.js";
import "../src/consent-heuristics.js";

const root = new URL("../src/", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");
const counts = { ads: 75_728, annoyances: 6_580, trackers: 119_438 };

test("background is a module worker that never uses dynamic import()", () => {
  const manifest = JSON.parse(read("manifest.json"));
  assert.equal(manifest.background.type, "module");
  assert.equal(manifest.background.service_worker, "background.js");
  const source = read("background.js").replace(/\/\/.*$/gm, "");
  assert.doesNotMatch(source, /\bimport\s*\(/, "import() is forbidden in service workers");
  assert.doesNotMatch(source, /\bimportScripts\s*\(/, "importScripts() is unavailable in module workers");
});

test("debug-only match events are feature-checked before use", () => {
  const source = read("background.js");
  assert.match(source, /HAS_DEBUG_FEEDBACK\s*=\s*Boolean\(dnr\.onRuleMatchedDebug\)/);
  assert.doesNotMatch(source.replace(/if \(HAS_DEBUG_FEEDBACK\) \{\s*dnr\.onRuleMatchedDebug/, ""), /onRuleMatchedDebug\.addListener/);
});

test("ruleset-info.json matches the shipped rule files", () => {
  const info = JSON.parse(read("rules/ruleset-info.json"));
  const manifest = JSON.parse(read("manifest.json"));
  for (const { id, path } of manifest.declarative_net_request.rule_resources) {
    const rules = JSON.parse(read(path));
    assert.equal(info[id].total, rules.length, `${id} total`);
    const expected = rules
      .filter((rule) => ["allow", "allowAllRequests", "modifyHeaders"].includes(rule.action.type))
      .map((rule) => rule.id)
      .sort((a, b) => a - b);
    assert.deepEqual(info[id].nonBlockingIds, expected, `${id} non-blocking ids`);
  }
});

test("all lists are enabled when the shared pool has room", () => {
  const plan = planRulesets(["ads", "annoyances", "trackers"], [], 300_000, counts);
  assert.deepEqual(plan, { enable: ["ads", "annoyances", "trackers"], skipped: [] });
});

test("another blocker using the pool: keep what fits, in priority order", () => {
  const plan = planRulesets(["ads", "annoyances", "trackers"], [], 90_000, counts);
  assert.deepEqual(plan, { enable: ["ads", "annoyances"], skipped: ["trackers"] });
});

test("rules already enabled by ClearBlock count toward the budget", () => {
  const plan = planRulesets(["ads", "annoyances", "trackers"], ["ads"], 130_000, counts);
  // 130,000 free + 75,728 already held by "ads" = room for all three lists.
  assert.deepEqual(plan, { enable: ["ads", "annoyances", "trackers"], skipped: [] });
});

test("smaller lists still fit when a bigger one does not", () => {
  const plan = planRulesets(["ads", "annoyances", "trackers"], [], 30_000, counts);
  assert.deepEqual(plan, { enable: ["annoyances"], skipped: ["ads", "trackers"] });
});

test("allowlist matching covers www and subdomains, not look-alikes", () => {
  const allowlist = ["example.com"];
  assert.equal(isSiteAllowed("www.example.com", allowlist), true);
  assert.equal(isSiteAllowed("news.example.com", allowlist), true);
  assert.equal(isSiteAllowed("badexample.com", allowlist), false);
  assert.equal(globalThis.ClearBlockConsent.isSiteAllowed("shop.example.com", allowlist), true);
  assert.equal(globalThis.ClearBlockConsent.isSiteAllowed("example.org", allowlist), false);
});

test("pause and allowlist outrank every bundled rule", async () => {
  const { PRIORITIES, buildPauseRule, buildAllowRule, buildCustomBlockRule } = await import("../src/core.js");
  const info = JSON.parse(read("rules/ruleset-info.json"));
  const highest = Math.max(...Object.values(info).map((value) => value.maxPriority));
  assert.ok(buildPauseRule(1).priority > highest);
  assert.ok(buildAllowRule("example.com", 1).priority > highest);
  assert.ok(buildCustomBlockRule("example.com", 1).priority > highest);
  assert.ok(PRIORITIES.pause > PRIORITIES.allow && PRIORITIES.allow > PRIORITIES.customBlock);
});
