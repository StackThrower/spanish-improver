import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { ChatRequestSchema, TutorTurnSchema } from "@/lib/schema";
import { kickoff, systemPrompt } from "@/lib/prompt";
import { isAuthenticated } from "@/lib/auth";

export const runtime = "nodejs";

const MODEL = process.env.CLAUDE_MODEL || "claude-haiku-5-5";
// Haiku 5.5 thinks adaptively; effort sets how hard. "medium" balances correction quality and latency.
const EFFORT = (process.env.CLAUDE_EFFORT || "medium") as "low" | "medium" | "high" | "xhigh" | "max";

const client = new Anthropic(); // reads ANTHROPIC_API_KEY (or an `ant auth login` profile)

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

  try {
    const response = await client.messages.parse({
      model: MODEL,
      max_tokens: 16000,
      system: systemPrompt(language, level, topic),
      messages,
      output_config: {
        effort: EFFORT,
        format: zodOutputFormat(TutorTurnSchema),
      },
    });

    // Haiku 5.5 has no server-side refusal fallback, so a declined message is reported to the student.
    if (response.stop_reason === "refusal") {
      return Response.json({ error: "The tutor couldn't answer that message. Try rephrasing it." }, { status: 422 });
    }
    if (response.stop_reason === "max_tokens" || !response.parsed_output) {
      return Response.json({ error: "The tutor's answer was incomplete. Please try again." }, { status: 502 });
    }
    return Response.json(response.parsed_output);
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError) {
      console.error("Anthropic authentication failed — check ANTHROPIC_API_KEY");
      return Response.json({ error: "Server is missing a valid Anthropic API key." }, { status: 500 });
    }
    if (error instanceof Anthropic.RateLimitError) {
      return Response.json({ error: "Too many requests — wait a moment and try again." }, { status: 429 });
    }
    if (error instanceof Anthropic.APIError) {
      console.error(`Anthropic API error ${error.status}:`, error.message);
      return Response.json({ error: "The tutor is unavailable right now." }, { status: 502 });
    }
    console.error(error);
    return Response.json(
      { error: "Unexpected server error — see the server log. On a fresh setup, check ANTHROPIC_API_KEY in .env.local." },
      { status: 500 },
    );
  }
}
