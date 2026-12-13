import Anthropic from "@anthropic-ai/sdk";
import { partialParse } from "@anthropic-ai/sdk/_vendor/partial-json-parser/parser";

/** Shared server-side Claude client and helpers for the API routes. */

export const MODEL = process.env.CLAUDE_MODEL || "claude-haiku-5-5";

// Haiku 5.5 thinks adaptively; effort sets how hard.
export type Effort = "low" | "medium" | "high" | "xhigh" | "max";

export const client = new Anthropic(); // reads ANTHROPIC_API_KEY (or an `ant auth login` profile)

/** Parse a JSON object that is still being written; returns null if it isn't an object yet. */
export function parsePartialObject(json: string): Record<string, unknown> | null {
  let parsed: unknown;
  try {
    parsed = partialParse(json);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
  return parsed as Record<string, unknown>;
}

/** A message for the browser and an HTTP status for an error thrown while calling Claude. */
export function errorMessage(error: unknown): { error: string; status: number } {
  if (error instanceof Anthropic.AuthenticationError) {
    console.error("Anthropic authentication failed — check ANTHROPIC_API_KEY");
    return { error: "Server is missing a valid Anthropic API key.", status: 500 };
  }
  if (error instanceof Anthropic.RateLimitError) {
    return { error: "Too many requests — wait a moment and try again.", status: 429 };
  }
  if (error instanceof Anthropic.APIError) {
    console.error(`Anthropic API error ${error.status}:`, error.message);
    return { error: "The tutor is unavailable right now.", status: 502 };
  }
  console.error(error);
  return {
    error: "Unexpected server error — see the server log. On a fresh setup, check ANTHROPIC_API_KEY in .env.local.",
    status: 500,
  };
}
