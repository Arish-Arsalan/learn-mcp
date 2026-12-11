import type { McpServer } from "@modelcontextprotocol/server";
import { env } from "cloudflare:workers";
import { z } from "zod";

// A DELIBERATELY BAD version of get_note, for comparison only.
// It is NOT registered in src/index.ts, so the server never exposes it.
export function registerBadTool(server: McpServer) {
  server.registerTool(
    "get", // vague name: get what?
    {
      description: "gets stuff", // useless description: when should the model use it?
      inputSchema: z.object({ id: z.string() }), // loose schema: any text is accepted
      // no annotations: the host can't tell whether it is safe
    },
    async ({ id }) => {
      const raw = await env.NOTES.get(`note:${id}`);
      if (!raw) return { isError: true, content: [{ type: "text" as const, text: "ERR_404" }] }; // vague error
      return { content: [{ type: "text" as const, text: raw }] }; // no structured output, only a raw JSON string
    },
  );
}