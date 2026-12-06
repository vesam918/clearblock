import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../src/youtube.js", import.meta.url), "utf8");
const listed = (name) => {
  const match = source.match(new RegExp(`const ${name} = \\[([\\s\\S]*?)\\];`));
  return match ? [...match[1].matchAll(/"([^"]+)"/g)].map(([, value]) => value) : [];
};

test("nothing inside the video player is removed (it holds the Skip button)", () => {
  const removed = listed("PAGE_AD_SELECTORS");
  assert.ok(removed.length > 0);
  for (const selector of removed) {
    assert.doesNotMatch(selector, /video-ads|ytp-ad|ad-module|movie_player|html5-video/, selector);
  }
});

test("YouTube's Skip button is recognised in its known designs", () => {
  const skip = listed("SKIP_SELECTORS");
  for (const selector of [".ytp-skip-ad-button", ".ytp-ad-skip-button", ".ytp-ad-skip-button-modern"]) {
    assert.ok(skip.includes(selector), selector);
  }
  assert.match(source, /\.html5-video-player\.ad-showing/, "only acts while an ad is showing");
});
