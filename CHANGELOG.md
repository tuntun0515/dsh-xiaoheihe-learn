# Changelog

## 0.1.1 — 2026-12-21
- Do not override `XHH_CREDENTIALS` with an empty string when unset; let the helper fall back to its default local credentials file.

## 0.1.0 — 2026-12-21
- New independent public plugin repo.
- Read-only `xiaoheihe_read` tool: feed / search / post context.
- Depends on the MIT helper XIAOHEIHE_MCP; no posting, commenting, messaging or credential handling in this plugin.
- Explicit untrusted network-text banner; helper/credential errors surfaced as non-success states.
