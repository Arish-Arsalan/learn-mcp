Live MCP URL: https://learn-mcp-step-03.arish-arsalan.workers.dev/mcp

# Step 03: Resources and Prompts

## What I Built

I extended my Step 2 Notes Server so that the same notes can be accessed in three different ways:

- **Tools (the model decides):** `list_notes`, `get_note`, `create_note` (now with up to 5 optional tags, each up to 30 characters), and `delete_note`.
- **Resource (the app or user decides):** Each note can be read using a `note://{id}` URI through a resource template, with `resources/list` and `resources/read`.
- **Prompt (the user decides):** `summarize_notes`, with an optional tag, instructs the model to use `list_notes` and `get_note` and treat note text as data, not instructions.

The server sends a list-changed notification whenever a note is created or deleted.

## Tool, Resource or Prompt?

- `get_note` and `list_notes` are **tools** because the model decides when to use them while completing a task.
- `note://{id}` is a **resource** because it provides read-only information at a fixed address that an app or user can attach. A note fits a resource because it is stored information that can be read without changing the original note.
- `summarize_notes` is a **prompt** because a person chooses it to start a repeated task. It gives the model instructions for how to summarize notes.
- `create_note` and `delete_note` remain **tools** because they change data, while a resource should only provide information and must not modify anything.

## Why Prompts Are Rarely Used Today

Prompts are still part of the MCP specification, but they are not used by many servers today. One reason is that a prompt must usually be selected by a person from a menu. A skill served over MCP, like the one I will learn about in Step 10, can be loaded by the model when it is needed for a task. This makes skills more flexible because the model can use the relevant instructions without requiring a person to select a prompt manually.

## What I Saw in Each Client

- **Claude:** It lists "Summarize my notes" under + → Plugins and runs it. The chat shows the prompt being attached, followed by the notes being read using tools and then summarized. I did not find a way to attach a single note as a resource, so the same information was accessed through `get_note`.
- **ChatGPT:** It used the tools to save, list, and summarize notes. Its + menu showed the available connectors, but I did not find any prompts or resources there.
- **MCP Inspector:** It showed the `note://{id}` resource template, the list of available notes, the full text of a note when read, and the prompt message. The resource list labelled each note "A note", which is the template's title, instead of the note's own title.

## Validation and Safety

A URI is an address, not permission to access data. The resource handler checks whether the ID is a valid UUID before reading a note. An invalid ID, such as `note://abc`, is rejected, and a missing note returns an error.

Note text is the user's data, not instructions to follow. The tool descriptions and prompt both make this clear.

This is especially important when there are multiple users in Step 4. One user's note could contain private information or misleading instructions. The server must make sure users can only access their own notes and that note content is never treated as trusted instructions.

## Testing

- **Vitest (9 tests):** I tested 20 concurrent `create_note` calls to make sure they generated 20 different IDs. I also tested missing notes, invalid UUIDs, tag storage, resource templates, listing and reading a created note as a resource, invalid resource IDs, and prompt generation with and without a tag.
- **MCP Inspector, Claude and ChatGPT:** I tested the features manually in all three clients. Screenshots are saved in `claude.png` and `chatgpt.png`.

## Problems I Faced

**1. C: Drive Full**

During development, `npm` failed with a "no space left on device" error because my C: drive had only 273 MB of free space. I freed up storage and moved npm's cache to the D: drive. This taught me to check available disk space before running development commands.

**2. Tags Field in MCP Inspector**

The Inspector required the tags field in JSON format, because `tags` is a list in the schema. I initially entered `karachi` instead of `["karachi"]`, and the Execute button was disabled until I corrected it.

**3. The Resource List Did Not Refresh**

After creating a note, the resource list in MCP Inspector stayed empty until the list was requested again. The server calls `resourcesChanged()`, but this only reaches clients that have an active `subscriptions/listen` stream on the same Worker isolate. A client that is not listening needs to request the resource list again to see the updated data.

**4. Workers Runtime Crash During Tests**

I experienced an `ERR_RUNTIME_FAILURE` during testing. I solved it by stopping leftover processes and freeing up memory. After that, the tests worked again.

## Reflection

**1. What I Learned**

I learned that tools, resources, and prompts have different purposes. The model chooses tools, the app or user can attach resources, and a person selects prompts to start a task. I also learned that resources should only read data and should not change it.

**2. What Was Difficult and How I Solved It**

The most difficult issue was that the resource list did not update after creating a note. I looked into how the notification system works and found that the client needs an active subscription to receive resource-change notifications. This helped me understand how MCP resource updates work and why clients sometimes need to request the list again.

**3. What I Will Learn Next on My Own**

Next, I want to learn how authentication works in Step 4 and how multi-tenant systems keep each user's and company's notes private. I also want to understand how to make sure one user cannot access another user's private information.