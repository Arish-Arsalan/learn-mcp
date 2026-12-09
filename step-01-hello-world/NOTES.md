Live MCP URL: https://learn-mcp-step-01.arish-arsalan.workers.dev/mcp

Opening the URL in a browser shows "Method not allowed" because MCP tool calls use POST, not GET. Test it with the MCP Inspector, Claude or ChatGPT.

## What I built
I built a remote MCP server on Cloudflare Workers with two tools:
- `greet`: returns a greeting for a name.
- `get_time`: returns the current time, optionally in a given timezone (default UTC).

The goal was to have a live `/mcp` URL that Claude and ChatGPT can reach.

## How it works
The server is stateless. A function `createServer()` builds a fresh `McpServer` for every request, and only the handler (`createMcpHandler`) is created once at module level. If one server object were shared between requests, two users calling at the same time could affect each other's requests, because the Worker keeps running between requests. Anything that must last between calls would need a store like KV or a database, not memory.

## Choices I made
- `z.object` schemas: they validate the input, so a tool only runs with correct data.
- `readOnlyHint`: both tools only read information and change nothing, and this tells the client that.
- Friendly timezone error: a bad timezone returns a clear message with `isError: true` instead of crashing, so the model can fix its input.
- Tool descriptions say what each tool does and when to use it, so the model picks the right one.

## How to run it
npm install, npm run dev, npm test, npx wrangler deploy.

## Testing
My Vitest test sends 20 `greet` calls at the same time with different names and checks that each reply contains only its own name. It does one warm-up call first, because the first call is slow. I tested `get_time` and `greet` by hand in the MCP Inspector, in Claude and in ChatGPT. I also tried an invalid timezone to see the error message.

## Problems I hit
1. C:  drive full: npm failed with "no space left on device". I deleted many temporary files to free up space on C:.
2. Runtime crash: `wrangler types` crashed with an access violation in the Workers runtime. I installed the latest Visual C++ Redistributable and restarted the PC.
3. TypeScript 7 binary: `tsc` could not find the Windows binary package. I installed `@typescript/typescript-win32-x64` and the type check worked.
4. Test timeout: the test failed after 5 seconds. I added a warm-up call and raised the timeout to 30 seconds.

## Reflection
1. What I learned: A stateless MCP server builds a new server for every request, so nothing is shared between users, and the 20-call test proves it. 
2. What was hard and how I got past it: The setup errors (full disk, runtime crash, TypeScript binary) were hard. I read each error message and fixed one problem at a time until the tests passed.
3. What I will learn next on my own: Authentication with Better Auth in Step 4, and how tenants and roles keep one company's data separate from another's.