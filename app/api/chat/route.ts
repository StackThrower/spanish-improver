import type Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { ChatRequestSchema, TutorTurnSchema, type ChatEvent, type TutorTurn } from "@/lib/schema";
import { kickoff, systemPrompt } from "@/lib/prompt";
import { isAuthenticated } from "@/lib/auth";
import { MODEL, client, errorMessage, parsePartialObject, type Effort } from "@/lib/anthropic";

export const runtime = "nodejs";

// "medium" balances correction quality and latency.
const EFFORT = (process.env.CLAUDE_EFFORT || "medium") as Effort;
// The opening greeting has no student message to check, so it needs little thinking; keep it quick.
const KICKOFF_EFFORT = (process.env.CLAUDE_KICKOFF_EFFORT || "low") as Effort;

/**
 * The fields of a partial JSON object that are already complete. Fields arrive one after another,
 * so every field except the one being written is finished.
 */
function completeFields(json: string): Partial<TutorTurn> {
  const parsed = parsePartialObject(json);
  if (!parsed) return {};
  return Object.fromEntries(Object.entries(parsed).slice(0, -1)) as Partial<TutorTurn>;
}

/**
 * Streams the tutor's turn as newline-delimited JSON (see ChatEvent): "partial" events carry the
 * fields finished so far, so the browser can show the corrections and speak the reply while the
 * translations and the word alignment are still being written; "done" carries the whole turn.
 */
export async function POST(req: Request) {
  // The proxy already gates this route; checking here too keeps the API closed if the matcher changes.
  if (!(await isAuthenticated(req))) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const parsed = ChatRequestSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }
  const { language, level, topic, history } = parsed.data;

  const messages: Anthropic.MessageParam[] = [{ role: "user", content: kickoff(topic) }, ...history];
  if (messages[messages.length - 1].role !== "user") {
    return Response.json({ error: "The last message must come from the student" }, { status: 400 });
  }

  const stream = client.messages.stream(
    {
      model: MODEL,
      max_tokens: 16000,
      // The system prompt and earlier turns repeat on every request of a conversation; cache them.
      cache_control: { type: "ephemeral" },
      system: systemPrompt(language, level, topic),
      messages,
      output_config: {
        effort: history.length === 0 ? KICKOFF_EFFORT : EFFORT,
        format: zodOutputFormat(TutorTurnSchema),
      },
    },
    { signal: req.signal }, // stop generating if the student leaves or restarts
  );

  const encoder = new TextEncoder();
  let open = true; // false once the browser has gone away
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: ChatEvent) => {
        if (open) controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
      };
      let sentFields = 0;

      stream.on("text", (_delta, snapshot) => {
        const fields = completeFields(snapshot);
        const count = Object.keys(fields).length;
        if (count > sentFields) {
          sentFields = count;
          send({ type: "partial", turn: fields });
        }
      });

      try {
        const response = await stream.finalMessage();
        // Haiku 5.5 has no server-side refusal fallback, so a declined message is reported to the student.
        if (response.stop_reason === "refusal") {
          send({ type: "error", status: 422, error: "The tutor couldn't answer that message. Try rephrasing it." });
        } else if (response.stop_reason === "max_tokens" || !response.parsed_output) {
          send({ type: "error", status: 502, error: "The tutor's answer was incomplete. Please try again." });
        } else {
          send({ type: "done", turn: response.parsed_output });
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
      "X-Accel-Buffering": "no", // keep reverse proxies from holding the stream back
    },
  });
}
