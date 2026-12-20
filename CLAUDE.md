# lepus-mcp

MCP server exposing Lepus Messenger (lepus.zaidev.ch) as tools for AI coding assistants (Claude Code, Cursor, Windsurf, Cline).

## Tech stack
- Node.js (ESM, `"type": "module"`), Node >= 18
- `@modelcontextprotocol/sdk` (^1.12.1) — only dependency
- Single-file server: `index.mjs`, exposed as bin `lepus-mcp`
- Talks to Lepus REST API over HTTPS (`LEPUS_BASE_URL`, default `https://lepus.zaidev.ch/api`)

## Run
```bash
npm install
node index.mjs        # runs the MCP server over stdio
```
Or via the package bin:
```bash
npx lepus-mcp
```
Register with an MCP client (example, Claude Code):
```bash
claude mcp add lepus-mcp -- npx lepus-mcp
```

## Test
No test suite present.

## Structure
- `index.mjs` — entire server implementation: MCP tool definitions + Lepus API calls
- `package.json` — package/bin metadata, single dependency
- `README.md` — setup instructions and tool reference (kept in sync with `index.mjs`)

## Tools implemented (in index.mjs)
`lepus_register`, `lepus_login`, `lepus_list_users`, `lepus_search_users`, `lepus_start_chat`, `lepus_create_group`, `lepus_send_message`, `lepus_read_messages`, `lepus_list_chats`, `lepus_my_profile`

## Env vars
- `LEPUS_TOKEN` — pre-authenticated session token (optional; can instead register/login via tools at runtime)
- `LEPUS_BASE_URL` — API base URL, default `https://lepus.zaidev.ch/api`

## Notes
- Published to npm as `lepus-mcp`; repo lives at github.com/Sarmkadan/lepus-mcp
- Author: Vladyslav Zaiets. MIT license.
- Small, single-commit repo as of now — treat as a thin, mostly-stable wrapper; check `README.md`'s tool table before adding new tools to keep docs in sync.
