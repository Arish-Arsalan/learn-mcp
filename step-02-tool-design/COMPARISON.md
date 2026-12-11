# Good vs Bad Tool Design: `get_note`

## Side by Side

| | Bad Version | Good Version (`get_note`) |
|---|---|---|
| **Name** | `get`: the name doesn't show its purpose. | `get_note`: clearly says it reads a note. |
| **Description** | "gets stuff": unclear, and doesn't say when to use it. | Explains that it reads a note by ID, and when to use it. |
| **Input schema** | `z.string()`: accepts any text. | `z.uuid()`: accepts only a valid UUID. |
| **Error message** | `ERR_404`: doesn't explain the problem. | Gives a clear message and tells the model to call `list_notes`. |
| **Annotations** | No annotations. | `readOnlyHint: true`: says the tool doesn't change data. |
| **Output** | Returns only a raw JSON string. | Returns a short summary and structured data. |

## Why the Good Version Gets Called Correctly More Often

The AI model doesn't see the code only the tool's name, description and schema so these must be clear. A clear error message helps the model make the next call correctly while `ERR_404` creates confusion. The input schema rejects wrong data early so fewer incorrect calls reach the handler.

## What I Learned

I learned that a clear input schema matters most, because it rejects wrong inputs and makes the tool reliable and accurate.