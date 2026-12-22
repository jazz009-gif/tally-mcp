#!/usr/bin/env node
/**
 * tally-mcp — MCP server exposing Tally Prime to AI agents.
 *
 * Run: node dist/server.js   (stdio transport)
 * Env: TALLY_URL (default http://localhost:9000), TALLY_TIMEOUT_MS (default 30000)
 */
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import {
  TallyClient,
  TallyError,
  VoucherDraft,
  VoucherType,
} from "./tally-client.js";

const client = new TallyClient();
const server = new McpServer({ name: "tally-mcp", version: "0.1.0" });

const DATE_RE = /^\d{8}$/; // YYYYMMDD (Tally format)

function ok(payload: unknown) {
  return {
    content: [
      { type: "text" as const, text: typeof payload === "string" ? payload : JSON.stringify(payload, null, 2) },
    ],
  };
}

function fail(e: unknown) {
  const err = e as TallyError;
  return ok({
    error: String(err?.message ?? e),
    hint: err?.hint,
  });
}

// ---------------------------------------------------------------------------
// Read tools
// ---------------------------------------------------------------------------

server.tool(
  "tally_test_connection",
  "Ping Tally Prime and list loaded companies to verify the XML API is reachable.",
  {},
  async () => {
    try {
      const companies = await client.testConnection();
      return ok({
        connected: companies.length > 0,
        url: process.env.TALLY_URL ?? "http://localhost:9000",
        companies: companies.map((c) => c.name),
        hint: companies.length === 0 ? "Tally reachable but no companies loaded." : undefined,
      });
    } catch (e) {
      return fail(e);
    }
  }
);

server.tool(
  "tally_list_companies",
  "List all companies available in the connected Tally Prime instance.",
  {},
  async () => {
    try {
      return ok(await client.listCompanies());
    } catch (e) {
      return fail(e);
    }
  }
);

server.tool(
  "tally_list_ledgers",
  "List the full chart of accounts (ledger names, parent group, opening & closing balances). Use to map user words to exact ledger names.",
  {
    company: z.string().optional().describe("Company name as returned by tally_list_companies"),
  },
  async ({ company }) => {
    try {
      return ok(await client.listLedgers(company));
    } catch (e) {
      return fail(e);
    }
  }
);

server.tool(
  "tally_ledger_summary",
  "Summary for one ledger: parent group, opening balance, closing balance (as of today's books).",
  {
    ledger: z.string().describe("Ledger name (exact, or close — matching is case-insensitive)"),
    company: z.string().optional(),
  },
  async ({ ledger, company }) => {
    try {
      const summary = await client.ledgerSummary(ledger, company);
      if (!summary) {
        return ok({ found: false, searched: ledger, hint: "Call tally_list_ledgers and fuzzy-match the closest name." });
      }
      return ok({ found: true, ...summary });
    } catch (e) {
      return fail(e);
    }
  }
);

server.tool(
  "tally_trial_balance",
  "Trial balance rows (name + amount) for a date range.",
  {
    from: z.string().regex(DATE_RE, "Use Tally date format YYYYMMDD, e.g. 20260401"),
    to: z.string().regex(DATE_RE, "Use Tally date format YYYYMMDD, e.g. 20261231"),
    company: z.string().optional(),
  },
  async ({ from, to, company }) => {
    try {
      return ok(await client.trialBalance(from, to, company));
    } catch (e) {
      return fail(e);
    }
  }
);

server.tool(
  "tally_profit_loss",
  "Profit & Loss rows (name + amount) for a date range.",
  {
    from: z.string().regex(DATE_RE, "Use Tally date format YYYYMMDD"),
    to: z.string().regex(DATE_RE, "Use Tally date format YYYYMMDD"),
    company: z.string().optional(),
  },
  async ({ from, to, company }) => {
    try {
      return ok(await client.profitAndLoss(from, to, company));
    } catch (e) {
      return fail(e);
    }
  }
);

server.tool(
  "tally_gst_summary",
  "GST summary for a date range: output tax grouped by CGST/SGST/IGST rate buckets (ledger-name heuristic).",
  {
    from: z.string().regex(DATE_RE, "Use Tally date format YYYYMMDD"),
    to: z.string().regex(DATE_RE, "Use Tally date format YYYYMMDD"),
    company: z.string().optional(),
  },
  async ({ from, to, company }) => {
    try {
      return ok(await client.gstSummary(from, to, company));
    } catch (e) {
      return fail(e);
    }
  }
);

// ---------------------------------------------------------------------------
// Write tool
// ---------------------------------------------------------------------------

const lineSchema = z.object({
  ledger: z.string().describe("Ledger name exactly as in Tally's chart of accounts"),
  amount: z.number().positive().describe("Positive INR amount for this line"),
  isDebit: z.boolean().describe("true = debit side, false = credit side"),
});

server.tool(
  "tally_create_voucher",
  "Create a Sales / Purchase / Payment / Receipt / Journal voucher in Tally. All lines (including the party line) must net to zero. Verify ledger names with tally_list_ledgers first.",
  {
    type: z.enum(["Sales", "Purchase", "Payment", "Receipt", "Journal"]),
    date: z.string().regex(DATE_RE, "Use Tally date format YYYYMMDD, e.g. 20261223"),
    company: z.string().optional().describe("Company name; required if multiple companies are loaded"),
    party: z.string().optional().describe("Party ledger name (also set as PARTYLEDGERNAME)"),
    narration: z.string().optional(),
    voucherNumber: z.string().optional().describe("Leave empty to let Tally auto-number"),
    lines: z.array(lineSchema).min(2).describe("All accounting lines including the party line"),
  },
  async (args) => {
    try {
      const draft: VoucherDraft = {
        type: args.type as VoucherType,
        date: args.date,
        company: args.company,
        party: args.party,
        narration: args.narration,
        voucherNumber: args.voucherNumber,
        lines: args.lines,
      };
      const result = await client.createVoucher(draft);
      return ok({
        ...result,
        reminder:
          "Re-open the voucher in Tally GUI to visually confirm before treating it as final.",
      });
    } catch (e) {
      return fail(e);
    }
  }
);

// ---------------------------------------------------------------------------

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("tally-mcp: running on stdio, target " + (process.env.TALLY_URL ?? "http://localhost:9000"));
}

main().catch((e) => {
  console.error("tally-mcp fatal:", e);
  process.exit(1);
});
