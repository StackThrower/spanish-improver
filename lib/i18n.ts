import { LANGUAGES, type TargetLang } from "./languages";
import type { MistakeType } from "./schema";

export const HELP_LANGS = ["en", "uk", "ru"] as const;
export type HelpLang = (typeof HELP_LANGS)[number];

export function isHelpLang(value: unknown): value is HelpLang {
  return typeof value === "string" && (HELP_LANGS as readonly string[]).includes(value);
}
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
  chatTab: string;
  cardsTab: string;
  translateTab: string;
  addCard: string;
  inCards: string;
  removeCard: string;
  listen: string;
  topicTitle: string;
  topicSubtitle: string;
  randomTopic: string;
  topic: string;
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
  ru: {
    grammar: "Грамматика",
    verb_tense: "Время / наклонение глагола",
    agreement: "Согласование рода / числа",
    spelling: "Орфография",
    accent: "Ударение / диакритика",
    case: "Падеж",
    vocabulary: "Лексика",
    word_order: "Порядок слов",
    preposition: "Предлог",
    article: "Артикль",
    punctuation: "Пунктуация",
    style: "Естественнее",
  },
};

/** Ukrainian and Russian plural forms: 1 помилка / 2 помилки / 5 помилок. */
function slavicPlural(n: number, one: string, few: string, many: string): string {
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
      mistakesCount: (n) => `${n} ${slavicPlural(n, "помилка", "помилки", "помилок")}`,
      types: TYPES.uk,
      chatTab: "Розмова",
      cardsTab: "Картки",
      translateTab: "Переклад",
      addCard: "+ До карток",
      inCards: "✓ У картках",
      removeCard: "Прибрати з карток",
      listen: "Прослухати",
      topicTitle: "Про що поговоримо?",
      topicSubtitle: `Оберіть тему — ${name} почне розмову ${L.ukIns} саме про неї.`,
      randomTopic: "🎲 Випадкова тема",
      topic: "Тема:",
    };
  }
  if (help === "ru") {
    const name = L.tutor.nameRu;
    return {
      title: "Языковой репетитор",
      learning: "Изучаю",
      level: "Уровень",
      restart: "Новый разговор",
      logout: "Выйти",
      replay: "↻ Прослушать ещё раз",
      legend: "— так подчёркнуты ошибки в ваших сообщениях. Нажмите на ошибку, чтобы увидеть исправление и объяснение.",
      send: "Отправить",
      hint: "Enter — отправить · Shift+Enter — новая строка",
      placeholder: L.placeholder,
      status: {
        idle: `Ваша учительница ${L.ruGen}`,
        thinking: `${name} читает ваше сообщение…`,
        talking: `${name} говорит`,
        listening: `Слушаю… говорите ${L.ruAdv}`,
      },
      tutorRole: `${name}, ваша учительница ${L.ruGen}`,
      you: "Вы",
      corrected: "Правильно:",
      sayItInTarget: `${L.ruAdv[0].toUpperCase()}${L.ruAdv.slice(1)}:`,
      perfect: `✓ Без ошибок — ${L.cheer}`,
      checking: "Проверяю…",
      play: "▶ слушать",
      voice: "Голос вкл./выкл.",
      mic: `Говорите ${L.ruAdv}`,
      mistakesCount: (n) => `${n} ${slavicPlural(n, "ошибка", "ошибки", "ошибок")}`,
      types: TYPES.ru,
      chatTab: "Разговор",
      cardsTab: "Карточки",
      translateTab: "Перевод",
      addCard: "+ В карточки",
      inCards: "✓ В карточках",
      removeCard: "Убрать из карточек",
      listen: "Прослушать",
      topicTitle: "О чём поговорим?",
      topicSubtitle: `Выберите тему — ${name} начнёт разговор ${L.ruAdv} именно о ней.`,
      randomTopic: "🎲 Случайная тема",
      topic: "Тема:",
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
    chatTab: "Conversation",
    cardsTab: "Cards",
    translateTab: "Translate",
    addCard: "+ Add to cards",
    inCards: "✓ In cards",
    removeCard: "Remove from cards",
    listen: "Listen",
    topicTitle: "What shall we talk about?",
    topicSubtitle: `Pick a topic and ${name} will start the conversation in ${L.english} about it.`,
    randomTopic: "🎲 Random topic",
    topic: "Topic:",
  };
}

/** Strings for the flashcards section. */
export function cardStrings(help: HelpLang, target: TargetLang) {
  const L = LANGUAGES[target];
  if (help === "uk") {
    return {
      empty: `Карток ${L.ukGen} ще немає. У розмові чи в перекладі натисніть на будь-яке слово й виберіть «+ До карток».`,
      summary: (total: number, due: number) =>
        `${total} ${slavicPlural(total, "картка", "картки", "карток")} · ${due} на повторення`,
      modeDue: "На повторення",
      modeAll: "Усі",
      shuffle: "Перемішувати",
      reshuffle: "🔀 Перемішати",
      reverse: "Спершу переклад",
      showAnswer: "Показати відповідь",
      again: "✗ Ще раз",
      know: "✓ Знаю",
      progress: (i: number, n: number) => `${i} з ${n}`,
      done: "Готово! 🎉",
      caughtUp: "Наразі нічого повторювати — заходьте пізніше.",
      practiceAll: "Повторити всі картки",
      startOver: "Почати знову",
      allCards: (n: number) => `Усі картки (${n})`,
      delete: "Видалити",
      nextImage: "Інша картинка",
      hideImage: "Без картинки",
      listen: "Прослухати",
      hint: "Натисніть на картку, щоб перевернути · Пробіл — перевернути · ← ще раз · → знаю",
      box: (b: number) => `Рівень ${b}`,
    };
  }
  if (help === "ru") {
    return {
      empty: `Карточек ${L.ruGen} пока нет. В разговоре или в переводе нажмите на любое слово и выберите «+ В карточки».`,
      summary: (total: number, due: number) =>
        `${total} ${slavicPlural(total, "карточка", "карточки", "карточек")} · ${due} на повторение`,
      modeDue: "На повторение",
      modeAll: "Все",
      shuffle: "Перемешивать",
      reshuffle: "🔀 Перемешать",
      reverse: "Сначала перевод",
      showAnswer: "Показать ответ",
      again: "✗ Ещё раз",
      know: "✓ Знаю",
      progress: (i: number, n: number) => `${i} из ${n}`,
      done: "Готово! 🎉",
      caughtUp: "Сейчас повторять нечего — заходите позже.",
      practiceAll: "Повторить все карточки",
      startOver: "Начать заново",
      allCards: (n: number) => `Все карточки (${n})`,
      delete: "Удалить",
      nextImage: "Другая картинка",
      hideImage: "Без картинки",
      listen: "Прослушать",
      hint: "Нажмите на карточку, чтобы перевернуть · Пробел — перевернуть · ← ещё раз · → знаю",
      box: (b: number) => `Уровень ${b}`,
    };
  }
  return {
    empty: `No ${L.english} cards yet. In a conversation or a translation, tap any word and choose “+ Add to cards”.`,
    summary: (total: number, due: number) => `${total} card${total === 1 ? "" : "s"} · ${due} to review`,
    modeDue: "To review",
    modeAll: "All",
    shuffle: "Shuffle",
    reshuffle: "🔀 Reshuffle",
    reverse: "Translation first",
    showAnswer: "Show answer",
    again: "✗ Again",
    know: "✓ I know it",
    progress: (i: number, n: number) => `${i} of ${n}`,
    done: "Done! 🎉",
    caughtUp: "Nothing to review right now — come back later.",
    practiceAll: "Practise all cards",
    startOver: "Start over",
    allCards: (n: number) => `All cards (${n})`,
    delete: "Delete",
    nextImage: "Another picture",
    hideImage: "No picture",
    listen: "Listen",
    hint: "Tap the card to flip · Space flips · ← again · → I know it",
    box: (b: number) => `Level ${b}`,
  };
}

/** Strings for the "translate" section. */
export function translateStrings(help: HelpLang, target: TargetLang) {
  const L = LANGUAGES[target];
  if (help === "uk") {
    return {
      title: "Переклад публікацій",
      subtitle: `Вставте текст ${L.ukIns} — допис, новину чи статтю. Під кожним реченням з’явиться переклад, а будь-яке слово можна натиснути й додати до карток.`,
      placeholder: `Вставте сюди текст ${L.ukIns}…`,
      translate: "Перекласти",
      translating: "Перекладаю…",
      stop: "Зупинити переклад",
      clear: "Очистити",
      listen: "Озвучити",
      stopListening: "Зупинити",
      listenSentence: "Прослухати речення",
      showTranslation: "Показувати переклад",
      count: (n: number, max: number) => `${n} / ${max}`,
      tooLong: (max: number) => `Текст задовгий — не більше ${max} символів.`,
      hint: "Ctrl+Enter — перекласти · натисніть на слово, щоб побачити переклад і додати його до карток",
    };
  }
  if (help === "ru") {
    return {
      title: "Перевод публикаций",
      subtitle: `Вставьте текст на ${L.ruPrep} — пост, новость или статью. Под каждым предложением появится перевод, а любое слово можно нажать и добавить в карточки.`,
      placeholder: `Вставьте сюда текст на ${L.ruPrep}…`,
      translate: "Перевести",
      translating: "Перевожу…",
      stop: "Остановить перевод",
      clear: "Очистить",
      listen: "Озвучить",
      stopListening: "Остановить",
      listenSentence: "Прослушать предложение",
      showTranslation: "Показывать перевод",
      count: (n: number, max: number) => `${n} / ${max}`,
      tooLong: (max: number) => `Текст слишком длинный — не больше ${max} символов.`,
      hint: "Ctrl+Enter — перевести · нажмите на слово, чтобы увидеть перевод и добавить его в карточки",
    };
  }
  return {
    title: "Translate a post",
    subtitle: `Paste a text in ${L.english}: a post, a news story or an article. A translation appears under every sentence, and you can tap any word to add it to your cards.`,
    placeholder: `Paste a text in ${L.english} here…`,
    translate: "Translate",
    translating: "Translating…",
    stop: "Stop translating",
    clear: "Clear",
    listen: "Read aloud",
    stopListening: "Stop",
    listenSentence: "Listen to this sentence",
    showTranslation: "Show translation",
    count: (n: number, max: number) => `${n} / ${max}`,
    tooLong: (max: number) => `The text is too long: ${max} characters at most.`,
    hint: "Ctrl+Enter to translate · tap a word to see its translation and add it to your cards",
  };
}

/** Pick the `_en` / `_uk` / `_ru` variant of a multilingual field. */
export function pick<T extends Record<string, unknown>>(obj: T, base: string, lang: HelpLang): string {
  return String(obj[`${base}_${lang}`] ?? "");
}
