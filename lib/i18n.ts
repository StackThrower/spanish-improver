import type { MistakeType } from "./schema";

export type HelpLang = "en" | "uk";
export type Status = "idle" | "thinking" | "talking" | "listening";

type Strings = {
  level: string;
  restart: string;
  logout: string;
  replay: string;
  legend: string;
  send: string;
  hint: string;
  placeholder: string;
  status: Record<Status, string>;
  tutorRole: string;
  you: string;
  corrected: string;
  sayItInSpanish: string;
  perfect: string;
  checking: string;
  play: string;
  voice: string;
  mic: string;
  mistakesCount: (n: number) => string;
  types: Record<MistakeType, string>;
};

export const I18N: Record<HelpLang, Strings> = {
  en: {
    level: "Level",
    restart: "New conversation",
    logout: "Sign out",
    replay: "↻ Listen again",
    legend: "— mistakes in your messages are underlined like this. Tap one to see the fix and why.",
    send: "Send",
    hint: "Enter to send · Shift+Enter for a new line",
    placeholder: "Escribe en español…",
    status: {
      idle: "Your Spanish tutor",
      thinking: "Lucía is reading your message…",
      talking: "Lucía is speaking",
      listening: "Listening… speak in Spanish",
    },
    tutorRole: "Lucía, your Spanish tutor",
    you: "You",
    corrected: "Corrected:",
    sayItInSpanish: "In Spanish:",
    perfect: "✓ No mistakes — ¡perfecto!",
    checking: "Checking…",
    play: "▶ play",
    voice: "Voice on/off",
    mic: "Speak in Spanish",
    mistakesCount: (n) => `${n} mistake${n === 1 ? "" : "s"}`,
    types: {
      grammar: "Grammar",
      verb_tense: "Verb tense / mood",
      agreement: "Gender / number agreement",
      spelling: "Spelling",
      accent: "Accent mark",
      vocabulary: "Vocabulary",
      word_order: "Word order",
      preposition: "Preposition",
      article: "Article",
      punctuation: "Punctuation",
      style: "Natural phrasing",
    },
  },
  uk: {
    level: "Рівень",
    restart: "Нова розмова",
    logout: "Вийти",
    replay: "↻ Прослухати ще раз",
    legend: "— так підкреслено помилки у ваших повідомленнях. Натисніть на помилку, щоб побачити виправлення й пояснення.",
    send: "Надіслати",
    hint: "Enter — надіслати · Shift+Enter — новий рядок",
    placeholder: "Escribe en español…",
    status: {
      idle: "Ваша вчителька іспанської",
      thinking: "Лусія читає ваше повідомлення…",
      talking: "Лусія говорить",
      listening: "Слухаю… говоріть іспанською",
    },
    tutorRole: "Лусія, ваша вчителька іспанської",
    you: "Ви",
    corrected: "Правильно:",
    sayItInSpanish: "Іспанською:",
    perfect: "✓ Без помилок — ¡perfecto!",
    checking: "Перевіряю…",
    play: "▶ слухати",
    voice: "Голос увімк./вимк.",
    mic: "Говоріть іспанською",
    mistakesCount: (n) => {
      const m10 = n % 10;
      const m100 = n % 100;
      const word =
        m10 === 1 && m100 !== 11
          ? "помилка"
          : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)
            ? "помилки"
            : "помилок";
      return `${n} ${word}`;
    },
    types: {
      grammar: "Граматика",
      verb_tense: "Час / спосіб дієслова",
      agreement: "Узгодження роду / числа",
      spelling: "Орфографія",
      accent: "Знак наголосу",
      vocabulary: "Лексика",
      word_order: "Порядок слів",
      preposition: "Прийменник",
      article: "Артикль",
      punctuation: "Пунктуація",
      style: "Природніше звучання",
    },
  },
};

/** Pick the `_en` / `_uk` variant of a bilingual field. */
export function pick<T extends Record<string, unknown>>(obj: T, base: string, lang: HelpLang): string {
  return String(obj[`${base}_${lang}`] ?? "");
}
