const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

export async function sendRuntimeMessage(runtime, message, options = {}) {
  const attempts = options.attempts ?? 4;
  const delay = options.delay ?? wait;
  let lastError;

  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      const response = await runtime.sendMessage(message);
      if (response !== undefined) return response;
    } catch (error) {
      lastError = error;
    }
    if (attempt + 1 < attempts) await delay(50 * (attempt + 1));
  }

  throw new Error(lastError?.message || "ClearBlock background is still starting. Close and reopen the popup.");
}
