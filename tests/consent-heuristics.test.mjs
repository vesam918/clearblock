import test from "node:test";
import assert from "node:assert/strict";
import "../src/consent-heuristics.js";

const {
  classifyConsentText,
  isLikelyConsentOverlay,
  shouldUseFallback,
} = globalThis.ClearBlockConsent;

test("classifies explicit reject controls ahead of settings and accept controls", () => {
  assert.equal(classifyConsentText("Alle ablehnen"), "reject");
  assert.equal(classifyConsentText("Nur notwendige Cookies"), "reject");
  assert.equal(classifyConsentText("Einstellungen verwalten"), "settings");
  assert.equal(classifyConsentText("Alle akzeptieren"), "accept");
});

test("does not mistake ambiguous close or subscription choices for rejection", () => {
  assert.equal(classifyConsentText("Schließen"), "unknown");
  assert.equal(classifyConsentText("Mit Werbung weiter"), "unknown");
  assert.equal(classifyConsentText("PUR abonnieren"), "unknown");
});

test("recognizes high-confidence consent overlays from privacy language", () => {
  assert.equal(isLikelyConsentOverlay("Wir verwenden Cookies. Datenschutz Einstellungen Alle akzeptieren"), true);
  assert.equal(isLikelyConsentOverlay("Newsletter abonnieren und weiterlesen"), false);
});

test("fallback is allowed only for a blocking consent overlay without a safe action", () => {
  assert.equal(shouldUseFallback({ isConsent: true, isBlocking: true, hasSafeAction: false }), true);
  assert.equal(shouldUseFallback({ isConsent: true, isBlocking: false, hasSafeAction: false }), false);
  assert.equal(shouldUseFallback({ isConsent: false, isBlocking: true, hasSafeAction: false }), false);
  assert.equal(shouldUseFallback({ isConsent: true, isBlocking: true, hasSafeAction: true }), false);
});
