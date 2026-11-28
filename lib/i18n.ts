import { LANGUAGES, type TargetLang } from "./languages";
import type { MistakeType } from "./schema";

export type HelpLang = "en" | "uk";
export type Status = "idle" | "thinking" | "talking" | "listening";

type Strings = {
  title: string;
  learning: string;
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
  sayItInTarget: string;
  perfect: string;
  checking: string;
  play: string;
  voice: string;
  mic: string;
  mistakesCount: (n: number) => string;
  types: Record<MistakeType, string>;
};

const TYPES: Record<HelpLang, Record<MistakeType, string>> = {
  en: {
    grammar: "Grammar",
    verb_tense: "Verb tense / mood",
    agreement: "Gender / number agreement",
    spelling: "Spelling",
    accent: "Accent / diacritic",
    case: "Case ending",
    vocabulary: "Vocabulary",
    word_order: "Word order",
    preposition: "Preposition",
    article: "Article",
    punctuation: "Punctuation",
    style: "Natural phrasing",
  },
  uk: {
    grammar: "Граматика",
    verb_tense: "Час / спосіб дієслова",
    agreement: "Узгодження роду / числа",
    spelling: "Орфографія",
    accent: "Наголос / діакритика",
    case: "Відмінок",
    vocabulary: "Лексика",
    word_order: "Порядок слів",
    preposition: "Прийменник",
    article: "Артикль",
    punctuation: "Пунктуація",
    style: "Природніше звучання",
  },
};

function ukPlural(n: number, one: string, few: string, many: string): string {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}

/** Interface strings in the help language, for a tutor of the target language. */
export function uiStrings(help: HelpLang, target: TargetLang): Strings {
  const L = LANGUAGES[target];
  if (help === "uk") {
    const name = L.tutor.nameUk;
    return {
      title: "Репетитор мов",
      learning: "Вивчаю",
      level: "Рівень",
      restart: "Нова розмова",
      logout: "Вийти",
      replay: "↻ Прослухати ще раз",
      legend: "— так підкреслено помилки у ваших повідомленнях. Натисніть на помилку, щоб побачити виправлення й пояснення.",
      send: "Надіслати",
      hint: "Enter — надіслати · Shift+Enter — новий рядок",
      placeholder: L.placeholder,
      status: {
        idle: `Ваша вчителька ${L.ukGen}`,
        thinking: `${name} читає ваше повідомлення…`,
        talking: `${name} говорить`,
        listening: `Слухаю… говоріть ${L.ukIns}`,
      },
      tutorRole: `${name}, ваша вчителька ${L.ukGen}`,
      you: "Ви",
      corrected: "Правильно:",
      sayItInTarget: `${L.ukIns[0].toUpperCase()}${L.ukIns.slice(1)}:`,
      perfect: `✓ Без помилок — ${L.cheer}`,
      checking: "Перевіряю…",
      play: "▶ слухати",
      voice: "Голос увімк./вимк.",
      mic: `Говоріть ${L.ukIns}`,
      mistakesCount: (n) => `${n} ${ukPlural(n, "помилка", "помилки", "помилок")}`,
      types: TYPES.uk,
    };
  }
  const name = L.tutor.name;
  return {
    title: "Language Tutor",
    learning: "Learning",
    level: "Level",
    restart: "New conversation",
    logout: "Sign out",
    replay: "↻ Listen again",
    legend: "— mistakes in your messages are underlined like this. Tap one to see the fix and why.",
    send: "Send",
    hint: "Enter to send · Shift+Enter for a new line",
    placeholder: L.placeholder,
    status: {
      idle: `Your ${L.english} tutor`,
      thinking: `${name} is reading your message…`,
      talking: `${name} is speaking`,
      listening: `Listening… speak in ${L.english}`,
    },
    tutorRole: `${name}, your ${L.english} tutor`,
    you: "You",
    corrected: "Corrected:",
    sayItInTarget: `In ${L.english}:`,
    perfect: `✓ No mistakes — ${L.cheer}`,
    checking: "Checking…",
    play: "▶ play",
    voice: "Voice on/off",
    mic: `Speak in ${L.english}`,
    mistakesCount: (n) => `${n} mistake${n === 1 ? "" : "s"}`,
    types: TYPES.en,
  };
}

/** Pick the `_en` / `_uk` variant of a bilingual field. */
export function pick<T extends Record<string, unknown>>(obj: T, base: string, lang: HelpLang): string {
  return String(obj[`${base}_${lang}`] ?? "");
}
