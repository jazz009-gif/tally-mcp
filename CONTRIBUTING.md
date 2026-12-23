# Contributing to tally-mcp

Thanks for stepping in. This project exists because Tally's XML API behaves differently across versions, company types and settings — so the most valuable contributions are not code, they are **real XML payloads**.

## The highest-value contribution: payloads

1. Open an issue with the **Tally XML payload** template.
2. Paste one request/response pair from your Tally (any report, any tool).
3. Redact company/party names and real amounts — structure must stay intact.
4. Note your Tally Prime version and company type (trader / manufacturer / services).

We use payloads to fix parsers for setups we don't have access to.

## Dev setup

```bash
git clone https://github.com/jazz009-gif/tally-mcp.git
cd tally-mcp
npm install
npm run build
node dist/server.js   # should print "tally-mcp: running on stdio"
```

Connect your MCP client (see `examples/claude-code-setup.md`) and test against a Tally in **Educational Mode** with sample data — never your live company books.

## Code rules

- TypeScript strict mode; `npm run build` must pass with zero errors.
- XML parsing stays **defensive**: missing nodes → empty arrays, never crashes, never throws on shape differences.
- Every new MCP tool gets: zod schema with `.describe()` on every field, a `fail()`-wrapped error path, and a matching row in the README tools table.
- Every new skill gets: frontmatter `name` + `description` that says WHEN to trigger, a numbered workflow, and a Rules section (the rules sections are where the accounting safety lives — do not skip them).

## PR checklist

- [ ] `npm run build` passes
- [ ] Server starts (`node dist/server.js`)
- [ ] README tables updated (tools / skills)
- [ ] New behavior documented in `CHANGELOG.md`
