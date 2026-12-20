import { z } from "zod";
import { TARGET_LANGS } from "./languages";
import { TOPIC_IDS } from "./topics";

export const LEVELS = ["A1", "A2", "B1", "B2", "C1"] as const;
export type Level = (typeof LEVELS)[number];

export const MISTAKE_TYPES = [
  "grammar",
  "verb_tense",
  "agreement",
  "spelling",
  "accent",
  "case",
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
  correction: z.string().describe("The corrected fragment"),
  type: z.enum(MISTAKE_TYPES),
  explanation_en: z.string().describe("Short, friendly explanation in English"),
  explanation_uk: z.string().describe("The same explanation in Ukrainian"),
  explanation_ru: z.string().describe("The same explanation in Russian"),
});

/** One meaning unit of the tutor's reply, linked to the matching fragments of the translations. */
export const WordLinkSchema = z.object({
  word: z.string().describe("A word or short fixed expression copied exactly from reply"),
  en: z
    .string()
    .describe("The matching fragment copied exactly from reply_en, or an empty string if it has no counterpart"),
  uk: z
    .string()
    .describe("The matching fragment copied exactly from reply_uk, or an empty string if it has no counterpart"),
  ru: z
    .string()
    .describe("The matching fragment copied exactly from reply_ru, or an empty string if it has no counterpart"),
});

/**
 * Fields are generated in this order and streamed to the browser as each one finishes:
 * the feedback on the student's message first, then the reply (spoken as soon as it's ready),
 * then the translations and the word alignment, which take the longest.
 */
export const TutorTurnSchema = z.object({
  mistakes: z.array(MistakeSchema),
  corrected_message: z
    .string()
    .describe("The student's whole message rewritten correctly and naturally in the language the student is learning"),
  praise_en: z.string().describe("One short encouraging note in English about what the student did well"),
  praise_uk: z.string().describe("The same note in Ukrainian"),
  praise_ru: z.string().describe("The same note in Russian"),
  reply: z
    .string()
    .describe("The tutor's spoken reply in the language the student is learning; it continues the conversation and ends with a question"),
  reply_en: z.string().describe("English translation of reply, or an empty string when reply is in English"),
  reply_uk: z.string().describe("Ukrainian translation of reply"),
  reply_ru: z.string().describe("Russian translation of reply"),
  reply_words: z
    .array(WordLinkSchema)
    .describe("Word-by-word alignment of reply with reply_en, reply_uk and reply_ru, covering every word of reply in order"),
});

export type Mistake = z.infer<typeof MistakeSchema>;
export type WordLink = z.infer<typeof WordLinkSchema>;
export type TutorTurn = z.infer<typeof TutorTurnSchema>;

/** One line of the newline-delimited JSON stream /api/chat answers with. */
export type ChatEvent =
  | { type: "partial"; turn: Partial<TutorTurn> }
  | { type: "done"; turn: TutorTurn }
  | { type: "error"; error: string; status: number };

/** Request body the browser sends to /api/chat. */
export const ChatRequestSchema = z.object({
  language: z.enum(TARGET_LANGS).default("es"),
  level: z.enum(LEVELS).default("A2"),
  topic: z.enum(TOPIC_IDS).optional(),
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

/** One meaning unit of a sentence to translate; same shape as WordLink, described for this use. */
const SentenceWordSchema = z.object({
  word: z.string().describe("A word or short fixed expression copied exactly from source"),
  en: z
    .string()
    .describe("The matching fragment copied exactly from en, or an empty string if it has no counterpart"),
  uk: z
    .string()
    .describe("The matching fragment copied exactly from uk, or an empty string if it has no counterpart"),
  ru: z
    .string()
    .describe("The matching fragment copied exactly from ru, or an empty string if it has no counterpart"),
});

/** One sentence of a text in the "translate" section, with its translations and word alignment. */
export const SentenceSchema = z.object({
  new_paragraph: z
    .boolean()
    .describe("True when the sentence starts a new paragraph or line of the text (always true for the first one)"),
  source: z.string().describe("The sentence copied exactly from the text"),
  en: z.string().describe("English translation of the sentence, or an empty string when the text is in English"),
  uk: z.string().describe("Ukrainian translation of the sentence"),
  ru: z.string().describe("Russian translation of the sentence"),
  words: z
    .array(SentenceWordSchema)
    .describe("Word-by-word alignment of source with en, uk and ru, covering every word of source in order"),
});

/** What Claude returns for a text to translate; sentences are streamed to the browser as each one finishes. */
export const TranslationSchema = z.object({
  sentences: z.array(SentenceSchema),
});

export type Sentence = z.infer<typeof SentenceSchema>;
export type Translation = z.infer<typeof TranslationSchema>;

export const MAX_TRANSLATE_CHARS = 25000;

/** Request body the browser sends to /api/translate. */
export const TranslateRequestSchema = z.object({
  language: z.enum(TARGET_LANGS).default("es"),
  text: z.string().trim().min(1).max(MAX_TRANSLATE_CHARS),
});

/** One line of the newline-delimited JSON stream /api/translate answers with. */
export type TranslateEvent =
  | { type: "partial"; sentences: Sentence[] }
  | { type: "done"; sentences: Sentence[] }
  | { type: "error"; error: string; status: number };
