# tally-mcp

**Talk to Tally Prime in plain language.** An open-source MCP server + agent skills that let Claude Code, Codex, Cursor (or any MCP client) query ledgers, reconcile GST, and create vouchers directly in **Tally Prime** — India's most-used accounting software.

> Now you just talk to Tally — no typing required.

[![CI](https://github.com/jazz009-gif/tally-mcp/actions/workflows/ci.yml/badge.svg)](https://github.com/jazz009-gif/tally-mcp/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Platform: Tally Prime](https://img.shields.io/badge/Platform-Tally%20Prime%202.x-teal)](https://www.tallysolutions.com/)

---

## Why this exists

Every Indian SME, CA and accountant uses Tally. Its XML API is powerful but ancient — nothing modern talks to it. Meanwhile businesses waste hours every day on things an AI agent can do in seconds:

- *"What's the outstanding on Marg Traders?"* — instead of opening 5 reports
- *"Check this month's GST — any rate mismatches?"* — instead of manual reconciliation
- *"Post this invoice"* — instead of typing a voucher entry by hand

There is **no serious open-source project** filling this gap. This repo is that gap, closed.

## What you get

| Layer | What it does |
|---|---|
| **MCP server** (`src/`) | Speaks Tally's XML API over HTTP (default `localhost:9000`) and exposes 8 tools to any MCP client |
| **Agent skills** (`skills/`) | Battle-tested workflows: ledger queries, GST reconciliation, invoice entry, daily reports |
| **Claude Code plugin** (`.claude-plugin/`) | One-shot install — server + skills together |

**Privacy by design:** everything runs on localhost against your own Tally. No cloud, no data leaving the machine.

## Quickstart

### 1. Build

```bash
git clone https://github.com/jazz009-gif/tally-mcp.git
cd tally-mcp
npm install && npm run build
```

### 2. Connect to Claude Code

```bash
claude mcp add tally -- node /path/to/tally-mcp/dist/server.js
```

Or use the bundled plugin (includes the skills too) — add the repo as a plugin, or wire `.mcp.json` manually:

```json
{
  "mcpServers": {
    "tally": { "command": "node", "args": ["/path/to/tally-mcp/dist/server.js"] }
  }
}
```

### 3. Start Tally Prime

Open Tally → `F1` (Help/Settings) → **Connectivity → Client/Server configuration** → make sure the server port is `9000` (default) and ODBC/API is enabled.

### 4. Talk to it

```
> tally_test_connection
> "What is Sundance Traders' closing balance?"
> "Show this quarter's GST summary, rate-wise"
> "Post this sales voucher: Rajesh Enterprises, ₹11,800 @18% GST, Delhi"
```

## MCP Tools

| Tool | Purpose |
|---|---|
| `tally_test_connection` | Ping Tally, verify XML API is up |
| `tally_list_companies` | List all companies in the Tally data folder |
| `tally_list_ledgers` | Full chart of accounts (name, group, balances) |
| `tally_ledger_summary` | One ledger's opening/closing + period movement |
| `tally_trial_balance` | Trial balance for a date range |
| `tally_profit_loss` | P&L for a date range |
| `tally_gst_summary` | Sales & tax collected, grouped by CGST/SGST/IGST rate |
| `tally_create_voucher` | Create Sales / Purchase / Payment / Receipt / Journal vouchers |

## Skills included

| Skill | When the agent uses it |
|---|---|
| `tally-ledger-query` | "How much does that party owe us?" — natural-language account lookups |
| `tally-gst-reconcile` | Month-end GST checks: rate mismatches, missing HSN, RCM entries |
| `tally-invoice-entry` | Turns invoice text/PDF details into a balanced Tally voucher |
| `tally-daily-reports` | Morning digest: sales, receipts, cash & bank position |

## Requirements

- **Tally Prime 2.x / 3.x+** running locally, XML API enabled on port 9000
- Node.js **18+**
- An MCP client (Claude Code, Codex CLI, Cursor, etc.)

> Ledger names in vouchers must match your Tally chart of accounts exactly — the skills handle the matching for you.

## Examples & docs

| Doc | What's inside |
|---|---|
| [`examples/demo-scenarios.md`](examples/demo-scenarios.md) | 4 copy-paste demo prompts with expected tool calls — also the base for the video demo |
| [`examples/claude-code-setup.md`](examples/claude-code-setup.md) | Full setup walkthrough + troubleshooting table |
| [`examples/sample-requests.md`](examples/sample-requests.md) | Raw `curl` XML cookbook — no MCP client needed |
| [`docs/PRO.md`](docs/PRO.md) | Open-core monetization plan (Pro modules, pricing) |
| [`CHANGELOG.md`](CHANGELOG.md) / [`CONTRIBUTING.md`](CONTRIBUTING.md) / [`SECURITY.md`](SECURITY.md) | History, how to contribute, security policy |

## Go-to-market / Pro

The core is MIT-licensed and always will be. We monetize the **pro layer** — see [`docs/PRO.md`](docs/PRO.md) for the full plan (TDS, e-invoice IRP, bank reconciliation, WhatsApp digests, multi-company dashboards).

## Roadmap

- [x] v0.1 — MCP server: companies, ledgers, trial balance, P&L, GST summary, voucher creation
- [ ] v0.2 — Stock items & inventory vouchers, godown support
- [ ] v0.3 — GSTR-1 JSON export, e-invoice IRP payload builder (Pro)
- [ ] v0.4 — Bank reconciliation assistant (Pro)
- [ ] v1.0 — Stable API, published npm package (`npx tally-mcp`)

## Contributing

PRs welcome — especially real-world Tally XML payloads from different Tally versions and company setups. Open an issue with the **Tally XML payload** template (redact company data). See [`CONTRIBUTING.md`](CONTRIBUTING.md).

## License

[MIT](LICENSE) — free for personal and commercial use. Pro add-ons are distributed separately.
