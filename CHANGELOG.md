# Changelog

All notable changes to tally-mcp.

## [0.1.0] - 2026-12-24

### Added

- MCP server (`src/server.ts`) with 8 tools:
  `tally_test_connection`, `tally_list_companies`, `tally_list_ledgers`,
  `tally_ledger_summary`, `tally_trial_balance`, `tally_profit_loss`,
  `tally_gst_summary`, `tally_create_voucher`
- Tally Prime XML client (`src/tally-client.ts`): TDL collection exports,
  built-in report exports, voucher import with debit/credit balancing check
- 4 agent skills: `tally-ledger-query`, `tally-gst-reconcile`,
  `tally-invoice-entry`, `tally-daily-reports`
- Claude Code plugin config (`.claude-plugin/plugin.json` + `.mcp.json`)
- `docs/PRO.md` — open-core monetization plan
- Examples: Claude Code setup guide, raw XML request cookbook, demo scenarios
- CI workflow (build + server smoke test)
