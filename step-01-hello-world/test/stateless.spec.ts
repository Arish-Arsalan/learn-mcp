import { exports } from "cloudflare:workers";
import { describe, it, expect } from "vitest";

async function callGreet(name: string) {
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
      params: { name: "greet", arguments: { name } },
    }),
  });
  return { status: res.status, body: await res.text() };
}

describe("stateless server", () => {
  it("keeps 20 concurrent greet calls separate", async () => {
    await callGreet("warmup"); // first call is slow, so do it alone

    const names = Array.from({ length: 20 }, (_, i) => `User${i}`);
    const results = await Promise.all(names.map(callGreet));

    results.forEach((r, i) => {
      expect(r.status).toBe(200);
      expect(r.body).toContain(`Hello, ${names[i]}!`);
      for (const other of names) {
        if (other !== names[i]) expect(r.body).not.toContain(`Hello, ${other}!`);
      }
    });
  }, 30_000);
});