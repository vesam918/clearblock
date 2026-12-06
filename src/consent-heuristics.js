const normalize = (value) => String(value || "").replace(/\s+/g, " ").trim().toLowerCase();

const REJECT_PATTERNS = [
  /\b(alle|all|tout|tous|tutte|todos?)\s+(ablehnen|reject|refuser|rifiuta|rechazar)\b/,
  /\b(ablehnen|reject all|refuse all|decline all|tout refuser|rifiuta tutti|rechazar todo)\b/,
  /\b(nur|only|uniquement|solo|solamente)\s+(notwendige|necessary|essentiel(?:s)?|necessari|necesari)\w*\b/,
  /\b(continue without|weiter ohne|sans accepter|continuer sans|prosegui senza|continuar sin)\b/,
  /\b(do not consent|nicht zustimmen|je refuse|non acconsento|no consiento)\b/,
];

const SETTINGS_PATTERNS = [
  /\b(einstellungen|settings|preferences|präferenzen|paramètres|preferenze|preferencias)\b/,
  /\b(manage|verwalten|personnaliser|configura|configurar)\b/,
];

const ACCEPT_PATTERNS = [
  /\b(alle|all|tout|tous|tutte|todos?)\s+(akzeptieren|accept|accepter|accetta|aceptar)\b/,
  /\b(accept all|allow all|agree|zustimmen|j'accepte|accetta tutti|aceptar todo)\b/,
];

const CONSENT_PATTERNS = [
  /\b(cookie|cookies|consent|einwilligung|zustimmung|datenschutz|privacy|vie privée|confidentialité|privacidad|tracciamento|tracking)\b/,
  /\b(personalisierte? werbung|personalized ads?|publicité personnalisée|pubblicità personalizzata|publicidad personalizada)\b/,
];

function classifyConsentText(value) {
  const text = normalize(value);
  if (!text || text.length > 180) return "unknown";
  if (REJECT_PATTERNS.some((pattern) => pattern.test(text))) return "reject";
  if (SETTINGS_PATTERNS.some((pattern) => pattern.test(text))) return "settings";
  if (ACCEPT_PATTERNS.some((pattern) => pattern.test(text))) return "accept";
  return "unknown";
}

function isLikelyConsentOverlay(value) {
  const text = normalize(value).slice(0, 5000);
  const signals = CONSENT_PATTERNS.reduce((count, pattern) => count + Number(pattern.test(text)), 0);
  return signals >= 1 && (SETTINGS_PATTERNS.some((pattern) => pattern.test(text)) || ACCEPT_PATTERNS.some((pattern) => pattern.test(text)) || REJECT_PATTERNS.some((pattern) => pattern.test(text)));
}

function shouldUseFallback({ isConsent, isBlocking, hasSafeAction }) {
  return Boolean(isConsent && isBlocking && !hasSafeAction);
}

// Same matching as isSiteAllowed in core.js (content scripts can't import modules).
function isSiteAllowed(hostname, allowlist) {
  if (typeof hostname !== "string" || !Array.isArray(allowlist)) return false;
  const host = hostname.toLowerCase().replace(/^www\./, "").replace(/\.$/, "");
  return allowlist.some((domain) => host === domain || host.endsWith(`.${domain}`));
}

globalThis.ClearBlockConsent = Object.freeze({
  classifyConsentText,
  isSiteAllowed,
  isLikelyConsentOverlay,
  shouldUseFallback,
});
