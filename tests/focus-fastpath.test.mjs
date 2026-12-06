import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const source = fs.readFileSync(new URL("../src/focus-fastpath.js", import.meta.url), "utf8");
const context = { globalThis: {}, URL, location: { href: "about:blank" }, document: undefined };
vm.createContext(context);
vm.runInContext(source, context);
const api = context.globalThis.ClearBlockFocusFastPath;

test("recognizes FOCUS pages and CMP frames referred by FOCUS", () => {
  assert.equal(api.isFocusContext("https://www.focus.de/news", ""), true);
  assert.equal(api.isFocusContext("https://cmp.example/frame", "https://www.focus.de/"), true);
  assert.equal(api.isFocusContext("https://example.com/", "https://example.org/"), false);
});

test("targets the supplied FOCUS notice and Sourcepoint containers", () => {
  assert.match(api.blockerSelector, /#notice/);
  assert.match(api.blockerSelector, /sp_message_container/);
});
