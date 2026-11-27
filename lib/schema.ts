import { z } from "zod";

export const LEVELS = ["A1", "A2", "B1", "B2", "C1"] as const;
export type Level = (typeof LEVELS)[number];

export const MISTAKE_TYPES = [
  "grammar",
  "verb_tense",
  "agreement",
  "spelling",
  "accent",
  "vocabulary",
  "word_order",
  "preposition",
  "article",
  "punctuation",
  "style",
] as const;
export type MistakeType = (typeof MISTAKE_TYPES)[number];

/** What Claude must return every turn (enforced with structured outputs). */
export const MistakeSchema = z.object({
  wrong: z
    .string()
    .describe("The exact erroneous fragment, copied character-for-character from the student's message"),
  correction: z.string().describe("The corrected Spanish fragment"),
  type: z.enum(MISTAKE_TYPES),
  explanation_en: z.string().describe("Short, friendly explanation in English"),
  explanation_uk: z.string().describe("The same explanation in Ukrainian"),
});

export const TutorTurnSchema = z.object({
  mistakes: z.array(MistakeSchema),
  corrected_message: z
    .string()
    .describe("The student's whole message rewritten in correct, natural Spanish"),
  reply: z
    .string()
    .describe("Lucía's spoken reply in Spanish that continues the conversation and ends with a question"),
  reply_en: z.string().describe("English translation of reply"),
  reply_uk: z.string().describe("Ukrainian translation of reply"),
  praise_en: z.string().describe("One short encouraging note in English about what the student did well"),
  praise_uk: z.string().describe("The same note in Ukrainian"),
});

export type Mistake = z.infer<typeof MistakeSchema>;
export type TutorTurn = z.infer<typeof TutorTurnSchema>;

/** Request body the browser sends to /api/chat. */
export const ChatRequestSchema = z.object({
  level: z.enum(LEVELS).default("A2"),
  topic: z.string().max(200).optional(),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().min(1).max(4000),
      }),
    )
    .max(60),
});

export type ChatRequest = z.infer<typeof ChatRequestSchema>;
export type HistoryItem = ChatRequest["history"][number];
