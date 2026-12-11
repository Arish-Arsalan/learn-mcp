Live MCP URL: https://learn-mcp-step-02.arish-arsalan.workers.dev/mcp

# Step 02: Designing Good Tools (Remote MCP Notes Server)

## What I Built

I built a remote MCP Notes Server using Cloudflare Workers with four tools:

- `create_note`: Saves a note with a title (up to 100 characters) and a body (up to 2,000 characters).
- `list_notes`: Returns each note's ID, title, and creation date, but not the full text. It supports pagination with a default limit of 20 and a cursor for the next page.
- `get_note`: Reads the full content of a note using its ID.
- `delete_note`: Permanently deletes a note using its ID.

The notes are stored in Cloudflare Workers KV instead of the Worker's memory. Cloudflare can run multiple copies of a Worker, so data stored in memory might not be available during the next request. KV is shared across all copies. A new note can take up to about a minute to appear everywhere because KV is eventually consistent. This is acceptable for notes, but business data will need a database in Step 5.

## Design Decisions

- **Names and descriptions:** Each tool has a clear name and description explaining what it does and when to use it. For example, the model is instructed to use `list_notes` first to find a note and then `get_note` to read it. The model chooses tools based on their names and descriptions, not by looking at my code.
- **Input schemas (Zod):** `get_note` and `delete_note` require a valid UUID. Invalid IDs are rejected before the handler runs. `create_note` limits the title and body length, while `list_notes` restricts the limit to 1–50.
- **Annotations:** `list_notes` and `get_note` are marked as read-only. `delete_note` is marked as destructive, allowing a host to request confirmation before deletion.
- **Errors:** If a note does not exist, the tool returns an error explaining that no note has that ID and suggesting that the model call `list_notes`. This helps the model decide what to do next instead of assuming the server is down.
- **Output:** Every tool returns a short text summary along with structured data.

## Good Design vs. Bad Design

`src/bad-tool.ts` contains a deliberately poorly designed `get` tool. It has a vague name, an unclear description ("gets stuff"), no proper input validation, a generic `ERR_404` error, and no annotations. It is not registered in the server.

`COMPARISON.md` compares the bad tool with the properly designed `get_note` tool.

The most important difference is the error message. `ERR_404` does not tell the model how to recover, but an error message suggesting `list_notes` gives the model a clear next step. This makes the tool more useful and reliable.

## Testing

- **Vitest (3 tests):** I tested 20 concurrent `create_note` calls to make sure each received a unique ID and its own text. I also tested that a missing note returns an error mentioning `list_notes`, and that an invalid UUID is rejected before the handler runs.
- **MCP Inspector:** I created, listed, and read notes locally and on the deployed Worker. I also tested missing and invalid IDs.
- **Claude and ChatGPT:** I sent five prompts without mentioning any tool names. These prompts tested saving a note, listing notes, showing a note, looking for a note that does not exist, and deleting a note. I checked whether each model selected the correct tool. Screenshots are saved in `claude.png` and `chatgpt.png`.

## Problems I Faced

**1. Claude could not see my notes.**

During my first test Claude said there were "2 notes" but could not show their titles or IDs. Because of this it could not read or delete the notes.

The problem was that Claude was only reading the text part of the result, while `list_notes` was returning the IDs only inside `structuredContent`. I fixed this by changing the `ok()` helper so that the text response also included the data.

After redeploying the server Claude was able to display all the notes with their titles and dates.

This experience made me realize that returning structured data alone is not always enough. I needed to understand exactly what information the AI model could access. I was happy to find the issue and fix it successfully.

**2. Running commands from the wrong folder.**

Several times, I ran `npm` or `wrangler` commands from the repository root instead of the `step-02-tool-design` folder. This caused errors. I learned to enter the correct project folder before running commands.

**3. KV namespace already existed.**

When I tried to create the KV namespace a second time the command failed because it already existed. I solved this by running `wrangler kv namespace list` and using the existing namespace ID.

## Reflection

**1. What I Learned**

I learned that a tool's name and description help the model understand when to use it the schema validates input and error messages guide the model toward the correct next step. The "2 notes" problem taught me that I must check what the model actually receives not just what my server returns.

**2. What Was Difficult and How I Solved It**

The most difficult part was finding out why Claude could count my notes but could not display their IDs or titles. I inspected the tool-call result discovered that the information was only in `structuredContent` and fixed the issue by including the data in the text response as well.

**3. What I Will Learn Next on My Own**

Next, I want to understand how authentication works in Step 4 and how multi-tenant systems keep each company's notes separate and secure. I also want to learn more about protecting user data and building reliable MCP applications.