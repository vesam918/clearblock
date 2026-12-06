# Privacy Policy

ClearBlock is designed to work locally.

- It does **not** collect, transmit, sell, or share browsing history or personal data.
- It does **not** include analytics, telemetry, advertising, affiliate links, or accounts.
- Settings, allowlisted domains, custom blocked domains, and the aggregate blocked-request counter remain in Chrome's local extension storage.
- Filtering is performed by Chrome's Manifest V3 Declarative Net Request API using rules packaged with the extension.
- Consent-banner handling uses the bundled Consent-O-Matic engine. It periodically downloads its public consent-rule definitions (JSON data, never executed) from `raw.githubusercontent.com`. That request carries no browsing data, but like any web request it reveals your IP address to GitHub.
- Consent-O-Matic stores its consent choices (all optional categories off by default) and its per-site on/off list in Chrome's sync storage, so Chrome may sync them to your other devices if you use Chrome sync. ClearBlock's own settings stay in local storage.
- The extension requests access to websites solely to apply user-selected blocking and allowlisting rules and to refuse consent banners.

ClearBlock does not operate a backend service. Questions may be submitted through the project's GitHub issue tracker.
