import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const source = readFileSync(new URL("../src/youtube.js", import.meta.url), "utf8");

/** A tiny stand-in for a YouTube watch page, enough to drive youtube.js. */
function makePage({ hiddenAtStart = false } = {}) {
  const listeners = {};
  const classes = new Set(["html5-video-player"]);
  const children = [];
  const video = {
    muted: false, paused: false, duration: 15, currentTime: 3,
    pause() { this.paused = true; },
    play() { this.paused = false; return Promise.resolve(); },
  };
  const element = (tag) => ({
    tag, className: "", dataset: {}, textContent: "", innerHTML: "", isConnected: true,
    setAttribute() {}, append(...nodes) { children.push(...nodes); },
    remove() { this.isConnected = false; const i = children.indexOf(this); if (i >= 0) children.splice(i, 1); },
  });
  const player = {
    classList: { contains: (name) => classes.has(name) },
    querySelector: (selector) => (selector === "video" ? video : null),
    querySelectorAll: () => [],
    append(node) { node.isConnected = true; children.push(node); },
  };
  const document = {
    title: "My video - YouTube",
    hidden: hiddenAtStart,
    head: element("head"),
    documentElement: element("html"),
    createElement: element,
    createTextNode: (text) => ({ text }),
    querySelector: (selector) => (selector.startsWith(".html5-video-player") ? player : null),
    querySelectorAll: () => [],
    addEventListener: (type, fn) => { (listeners[type] ||= []).push(fn); },
  };
  let tick;
  const context = {
    document, console,
    Node: { ELEMENT_NODE: 1 }, HTMLElement: class {},
    getComputedStyle: () => ({}),
    MutationObserver: class { observe() {} disconnect() {} },
    setInterval: (fn) => { tick = fn; return 1; },
    clearInterval: () => {},
    chrome: {
      storage: {
        local: { get: (_key, callback) => callback({ settings: { enabled: true, blockAds: true } }) },
        onChanged: { addListener() {} },
      },
    },
  };
  vm.runInNewContext(source, context);
  return {
    video, document,
    cover: () => children.find((node) => node.className === "clearblock-adbreak" && node.isConnected),
    startAd: () => { classes.add("ad-showing"); tick(); },
    endAd: () => { classes.delete("ad-showing"); tick(); },
    tick: () => tick(),
    setHidden(hidden) { document.hidden = hidden; (listeners.visibilitychange || []).forEach((fn) => fn()); },
  };
}

test("during an ad: muted, covered, countdown in the tab title", () => {
  const page = makePage();
  page.startAd();
  assert.equal(page.video.muted, true);
  assert.ok(page.cover());
  assert.match(page.document.title, /^🔇 Ad · 0:12 · My video - YouTube$/);
  page.endAd();
  assert.equal(page.video.muted, false, "sound comes back");
  assert.equal(page.cover(), undefined);
  assert.equal(page.document.title, "My video - YouTube");
  assert.equal(page.video.paused, false);
});

test("leaving the tab during an ad holds the video until you come back", () => {
  const page = makePage();
  page.startAd();
  page.setHidden(true);
  page.endAd();
  assert.equal(page.video.paused, true, "video waits");
  assert.match(page.document.title, /^▶ Ready · /);
  page.setHidden(false);
  assert.equal(page.video.paused, false, "video resumes on return");
  assert.equal(page.document.title, "My video - YouTube");
});

test("background listening is not interrupted", () => {
  const page = makePage({ hiddenAtStart: true });
  page.startAd();
  assert.equal(page.video.muted, true);
  page.endAd();
  assert.equal(page.video.paused, false, "music keeps playing after the ad");
});

test("a user who muted the video stays muted after the ad", () => {
  const page = makePage();
  page.video.muted = true;
  page.startAd();
  page.endAd();
  assert.equal(page.video.muted, true);
});
