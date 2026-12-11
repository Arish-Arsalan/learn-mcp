import { exports } from "cloudflare:workers";
import { describe, it, expect } from "vitest";

// Sends one MCP tool call and returns the parsed JSON-RPC result.
async function callTool(name: string, args: Record<string, unknown>) {
  const res = await exports.default.fetch("http://example.com/mcp", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name, arguments: args },
    }),
  });
  const text = await res.text();
  // The reply may be plain JSON or a server-sent event ("data: {...}").
  const dataLine = text.split("\n").find((l) => l.startsWith("data:"));
  const json = JSON.parse(dataLine ? dataLine.slice(5).trim() : text);
  return json.result;
}

describe("notes server", () => {
  it("keeps 20 concurrent create_note calls separate", async () => {
    await callTool("list_notes", {}); // the first call is slow, so warm up alone

    const titles = Array.from({ length: 20 }, (_, i) => `Note ${i}`);
    const results = await Promise.all(
      titles.map((title) => callTool("create_note", { title, body: `Body of ${title}` })),
    );

    // Each reply must carry its own title, and every note must get its own id.
    results.forEach((r, i) => expect(r.structuredContent.title).toBe(titles[i]));
    const ids = results.map((r) => r.structuredContent.id);
    expect(new Set(ids).size).toBe(20);

    // Read each note back: the stored text must match what was written.
    const reads = await Promise.all(ids.map((id) => callTool("get_note", { id })));
    reads.forEach((r, i) => expect(r.structuredContent.body).toBe(`Body of ${titles[i]}`));
  }, 30_000);

  it("returns a recoverable error for a note that does not exist", async () => {
    const r = await callTool("get_note", { id: "123e4567-e89b-12d3-a456-426614174000" });
    expect(r.isError).toBe(true);
    expect(r.content[0].text).toContain("list_notes");
  });

  it("rejects an id that is not a UUID before the handler runs", async () => {
    const r = await callTool("get_note", { id: "abc" });
    expect(r.isError).toBe(true);
    expect(r.content[0].text).toContain("Invalid");
  });
});