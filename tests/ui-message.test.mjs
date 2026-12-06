import test from "node:test";
import assert from "node:assert/strict";
import { sendRuntimeMessage } from "../src/ui-message.mjs";

test("retries while the background worker is starting", async () => {
  let attempts = 0;
  const runtime = {
    async sendMessage() {
      attempts += 1;
      if (attempts < 3) return undefined;
      return { settings: { enabled: true }, stats: { total: 0 }, allowlist: [] };
    },
  };

  const response = await sendRuntimeMessage(runtime, { type: "GET_STATE" }, { delay: async () => {} });
  assert.equal(attempts, 3);
  assert.equal(response.settings.enabled, true);
});

test("reports a useful error when no ClearBlock response arrives", async () => {
  const runtime = { sendMessage: async () => undefined };
  await assert.rejects(
    sendRuntimeMessage(runtime, { type: "GET_STATE" }, { delay: async () => {}, attempts: 2 }),
    /background is still starting/i,
  );
});
