import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { TranslateRequestSchema, TranslationSchema, type Sentence, type TranslateEvent } from "@/lib/schema";
import { translatePrompt } from "@/lib/prompt";
import { isAuthenticated } from "@/lib/auth";
import { MODEL, client, errorMessage, parsePartialObject, type Effort } from "@/lib/anthropic";

export const runtime = "nodejs";

// Translating and aligning is mostly mechanical: "low" keeps long texts quick, and the browser
// translates a long text in parallel chunks.
const EFFORT = (process.env.CLAUDE_TRANSLATE_EFFORT || "low") as Effort;

/** The sentences of a partial translation that are already finished: all but the one being written. */
function completeSentences(json: string): Sentence[] {
  const sentences = parsePartialObject(json)?.sentences;
  return Array.isArray(sentences) ? (sentences.slice(0, -1) as Sentence[]) : [];
}

/**
 * Translates a text sentence by sentence, streamed as newline-delimited JSON (see TranslateEvent):
 * "partial" events carry the sentences finished so far, "done" carries all of them.
 */
export async function POST(req: Request) {
  if (!(await isAuthenticated(req))) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const parsed = TranslateRequestSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }
  const { language, text } = parsed.data;

  const stream = client.messages.stream(
    {
      model: MODEL,
      // A long post with two translations and a word-by-word alignment runs to well over 16K tokens.
      max_tokens: 64000,
      system: translatePrompt(language),
      messages: [{ role: "user", content: text }],
      output_config: { effort: EFFORT, format: zodOutputFormat(TranslationSchema) },
    },
    { signal: req.signal },
  );

  const encoder = new TextEncoder();
  let open = true;
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: TranslateEvent) => {
        if (open) controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
      };
      let sent = 0;

      stream.on("text", (_delta, snapshot) => {
        const sentences = completeSentences(snapshot);
        if (sentences.length > sent) {
          sent = sentences.length;
          send({ type: "partial", sentences });
        }
      });

      try {
        const response = await stream.finalMessage();
        if (response.stop_reason === "refusal") {
          send({ type: "error", status: 422, error: "This text couldn't be translated." });
        } else if (response.stop_reason === "max_tokens" || !response.parsed_output) {
          send({ type: "error", status: 502, error: "The translation was cut short. Try a shorter text." });
        } else {
          send({ type: "done", sentences: response.parsed_output.sentences });
        }
      } catch (error) {
        if (!req.signal.aborted) send({ type: "error", ...errorMessage(error) });
      } finally {
        if (open) controller.close();
        open = false;
      }
    },
    cancel() {
      open = false;
      stream.abort();
    },
  });

  return new Response(body, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
