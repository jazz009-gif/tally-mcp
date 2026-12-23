# Claude Code setup — full walkthrough

## 1. Build

```bash
git clone https://github.com/jazz009-gif/tally-mcp.git
cd tally-mcp
npm install && npm run build
```

## 2. Register the MCP server

```bash
claude mcp add tally -- node /absolute/path/to/tally-mcp/dist/server.js
```

Or edit `.mcp.json` directly:

```json
{
  "mcpServers": {
    "tally": { "command": "node", "args": ["/absolute/path/to/tally-mcp/dist/server.js"] }
  }
}
```

Environment variables (optional):

| Var | Default | Meaning |
|---|---|---|
| `TALLY_URL` | `http://localhost:9000` | Tally Prime XML API endpoint |
| `TALLY_TIMEOUT_MS` | `30000` | Per-request timeout |

## 3. Enable the Tally side

In Tally Prime: `F1` → **Settings → Connectivity → Client/Server configuration**:

- `TallyPrime acts as` → **Both** (or Server)
- Port → **9000**
- Restart Tally after changing.

## 4. Verify

Ask your agent: `test tally connection`. Expected output: `"connected": true` plus your company names.

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| `Cannot reach Tally at http://localhost:9000` | Tally not running, or API off | Start Tally, check step 3, restart Tally |
| `connected: false, no companies loaded` | No company open | Open a company in Tally (Alt+K company menu) |
| Tool returns `found: false` for a ledger | Name mismatch | Run `tally_list_ledgers`, copy the exact name |
| Voucher import fails with LINEERROR | Ledger does not exist / wrong voucher type | Create the ledger first, check VCHTYPE exists in company features |
| Connection works but reports empty | Wrong date range | Dates are `YYYYMMDD`; check the company's books begin date |

## Safety

- Test in **Educational Mode** or a backup company first — voucher import mutates real books.
- The server refuses unbalanced vouchers (debits ≠ credits) before they reach Tally.
