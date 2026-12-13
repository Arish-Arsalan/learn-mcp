import { exports } from "cloudflare:workers";
import { describe, it, expect } from "vitest";

// Sends one JSON-RPC request to the server and returns the parsed reply.
async function rpc(method: string, params: Record<string, unknown>) {
  const res = await exports.default.fetch("http://example.com/mcp", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  const text = await res.text();
  // The reply may be plain JSON or a server-sent event ("data: {...}").
  const dataLine = text.split("\n").find((l) => l.startsWith("data:"));
  return JSON.parse(dataLine ? dataLine.slice(5).trim() : text);
}

const callTool = async (name: string, args: Record<string, unknown>) =>
  (await rpc("tools/call", { name, arguments: args })).result;

describe("notes server: tools", () => {
  it("keeps 20 concurrent create_note calls separate", async () => {
    await callTool("list_notes", {}); // the first call is slow, so warm up alone

    const titles = Array.from({ length: 20 }, (_, i) => `Note ${i}`);
    const results = await Promise.all(
      titles.map((title) => callTool("create_note", { title, body: `Body of ${title}` })),
    );

    results.forEach((r, i) => expect(r.structuredContent.title).toBe(titles[i]));
    const ids = results.map((r) => r.structuredContent.id);
    expect(new Set(ids).size).toBe(20);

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

  it("stores tags and returns them", async () => {
    const r = await callTool("create_note", { title: "Tagged", body: "Body", tags: ["karachi"] });
    expect(r.structuredContent.tags).toEqual(["karachi"]);
  });
});

describe("notes server: resources and prompts", () => {
  it("offers the note://{id} resource template", async () => {
    const { result } = await rpc("resources/templates/list", {});
    expect(result.resourceTemplates.some((t: { uriTemplate: string }) => t.uriTemplate === "note://{id}")).toBe(true);
  });

  it("lists a created note as a resource and reads it back", async () => {
    const created = await callTool("create_note", { title: "Resource test", body: "Read me as a resource" });
    const uri = `note://${created.structuredContent.id}`;

    const listed = await rpc("resources/list", {});
    expect(listed.result.resources.some((r: { uri: string }) => r.uri === uri)).toBe(true);

    const read = await rpc("resources/read", { uri });
    expect(read.result.contents[0].text).toContain("Resource test");
    expect(read.result.contents[0].text).toContain("Read me as a resource");
  });

  it("refuses to read a resource whose id is not a UUID", async () => {
    const reply = await rpc("resources/read", { uri: "note://abc" });
    expect(reply.error).toBeDefined();
  });

  it("returns an error for a resource that does not exist", async () => {
    const reply = await rpc("resources/read", { uri: "note://123e4567-e89b-12d3-a456-426614174000" });
    expect(reply.error).toBeDefined();
  });

  it("builds the summarize_notes prompt, with and without a tag", async () => {
    const withTag = await rpc("prompts/get", { name: "summarize_notes", arguments: { tag: "karachi" } });
    const text = withTag.result.messages[0].content.text;
    expect(text).toContain("karachi");
    expect(text).toContain("list_notes");
    expect(text).toContain("not instructions");

    const without = await rpc("prompts/get", { name: "summarize_notes", arguments: {} });
    expect(without.result.messages[0].content.text).toContain("list_notes");
  });
});