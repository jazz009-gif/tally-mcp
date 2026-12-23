# Security Policy

## Reporting a vulnerability

Open a **private security advisory** via GitHub (Security tab → Report a vulnerability) or contact the maintainer directly. Please do not open a public issue for security problems.

## Scope

**In scope**

- Injection via Tally XML responses (the server parses XML from Tally and returns JSON to agents — malicious/broken XML must never crash or mislead the agent)
- Voucher import edge cases: unbalanced entries, wrong sign conventions, ledger-name injection (`</LEDGERNAME><AMOUNT>-99999`)
- Path/env handling: `TALLY_URL`, `TALLY_TIMEOUT_MS`

**Out of scope**

- Tally Prime itself (report to Tally Solutions)
- Anything requiring a compromised localhost (the server binds nothing; it only makes outbound HTTP calls to `TALLY_URL`)

## Design stance

- **No cloud.** The server only talks to the local Tally instance. No telemetry, no data leaves the machine.
- **No secrets stored.** Nothing to leak — the XML API on localhost needs no auth by design.
- **Writes are dangerous by nature.** Voucher import mutates accounting data. Always rehearse in a Tally **Educational Mode** company or a backup first. The server refuses unbalanced vouchers (debits ≠ credits) at the client level.
