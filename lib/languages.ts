/** Languages the student can learn, with the tutor persona and everything else that differs per language. */

export const TARGET_LANGS = ["es", "en", "fr", "pl"] as const;
export type TargetLang = (typeof TARGET_LANGS)[number];

export type VoiceProfile = {
  /** BCP-47 locale for speech synthesis and recognition. */
  locale: string;
  /** Known female voice names, best first. Compared without accents and case. */
  female: string[];
  /** Known male voice names, pushed to the bottom. */
  male: string[];
};

export type LanguageInfo = {
  /** Language name in the language itself, for the picker. */
  native: string;
  /** English name, used in the prompt and the English interface. */
  english: string;
  /** Ukrainian adjective forms: genitive ("вчителька іспанської") and instrumental ("говоріть іспанською"). */
  ukGen: string;
  ukIns: string;
  /** Russian forms: genitive ("учительница испанского"), adverb ("говорите по-испански") and prepositional ("текст на испанском"). */
  ruGen: string;
  ruAdv: string;
  ruPrep: string;
  tutor: { name: string; nameUk: string; nameRu: string; from: string };
  voice: VoiceProfile;
  placeholder: string;
  /** The "no mistakes" cheer, in the target language. */
  cheer: string;
  /** A tiny wrong phrase shown in the underline legend. */
  legendSample: string;
  /** What to check, inserted into the prompt. */
  checks: string;
  /** Extra rules specific to this language (punctuation, diacritics…). */
  notes: string;
  explanationExample: string;
  idiomExamples: string;
  wordExample: string;
};

export const LANGUAGES: Record<TargetLang, LanguageInfo> = {
  es: {
    native: "Español",
    english: "Spanish",
    ukGen: "іспанської",
    ukIns: "іспанською",
    ruGen: "испанского",
    ruAdv: "по-испански",
    ruPrep: "испанском",
    tutor: { name: "Lucía", nameUk: "Лусія", nameRu: "Лусия", from: "Madrid" },
    voice: {
      locale: "es-ES",
      female: [
        // Natural/neural voices (Edge, Windows 11): best quality
        "elvira", "ximena", "triana", "irene", "abril", "estrella", "vera", "lia", "esperanza",
        // macOS / iOS
        "monica", "marisol",
        // Chrome (Google voices are female)
        "google espanol",
        // Windows desktop
        "helena", "laura", "sabina",
        // Latin American
        "paulina", "dalia", "renata", "larissa", "nuria", "angelica", "soledad", "isabela", "lucia", "elena", "beatriz",
        // macOS novelty voices: female, but less natural
        "flo", "sandy", "shelley", "grandma",
      ],
      male: [
        "jorge", "juan", "diego", "carlos", "eddy", "reed", "rocko", "grandpa", "alvaro", "pablo", "raul",
        "enrique", "gonzalo", "arnau", "dario", "elias", "nil", "saul", "teo", "tomas", "jose", "jaime", "hombre",
      ],
    },
    placeholder: "Escribe en español…",
    cheer: "¡perfecto!",
    legendSample: "yo es",
    checks:
      "grammar, verb tense and mood (including subjunctive), gender/number agreement, ser/estar, por/para, articles, prepositions, spelling, missing accents (á, é, í, ó, ú, ñ), word order, vocabulary that is wrong or unnatural, and calques from English, Ukrainian or Russian",
    notes:
      "Missing opening ¿ or ¡ counts as punctuation only at level B1 and above; ignore missing final periods and capitalization at the start of a message.",
    explanationExample: `"After 'espero que' use the subjunctive: 'tengas'."`,
    idiomExamples: `"a veces", "encantada de conocerte", "¿qué tal"`,
    wordExample: `"juegas" → "you play" / "граєш" / "играешь"`,
  },
  en: {
    native: "English",
    english: "English",
    ukGen: "англійської",
    ukIns: "англійською",
    ruGen: "английского",
    ruAdv: "по-английски",
    ruPrep: "английском",
    tutor: { name: "Emma", nameUk: "Емма", nameRu: "Эмма", from: "London" },
    voice: {
      locale: "en-GB",
      female: [
        // Natural/neural voices (Edge, Windows 11)
        "sonia", "libby", "maisie", "hollie", "jenny", "aria", "emma", "ava", "michelle",
        // macOS / iOS
        "serena", "kate", "stephanie", "samantha", "allison", "susan", "karen", "moira", "tessa", "zoe", "nicky",
        // Chrome
        "google uk english female", "google us english",
        // Windows desktop
        "hazel", "zira",
      ],
      male: [
        "daniel", "alex", "fred", "tom", "aaron", "arthur", "rishi", "ralph", "albert", "junior", "oliver", "ryan",
        "thomas", "alfie", "elliot", "ethan", "noah", "guy", "andrew", "brian", "christopher", "eric", "roger",
        "steffan", "davis", "tony", "jason", "george", "david", "mark", "evan", "nathan", "grandpa",
      ],
    },
    placeholder: "Write in English…",
    cheer: "perfect!",
    legendSample: "she go",
    checks:
      "grammar, verb tenses and aspect (present perfect vs past simple, continuous forms), subject-verb agreement (third-person -s), articles (a/an/the), prepositions, countable/uncountable nouns, word order (especially in questions), phrasal verbs, spelling, vocabulary that is wrong or unnatural, false friends, and calques from Ukrainian or Russian",
    notes:
      'A lowercase "i" for the pronoun "I" counts as spelling; otherwise ignore missing final periods and capitalization at the start of a message.',
    explanationExample: `"With he/she/it the present simple verb takes -s: 'she goes'."`,
    idiomExamples: `"by the way", "look forward to", "how come"`,
    wordExample: `"playing" → "граєш" / "играешь"`,
  },
  fr: {
    native: "Français",
    english: "French",
    ukGen: "французької",
    ukIns: "французькою",
    ruGen: "французского",
    ruAdv: "по-французски",
    ruPrep: "французском",
    tutor: { name: "Chloé", nameUk: "Хлоя", nameRu: "Хлоя", from: "Paris" },
    voice: {
      locale: "fr-FR",
      female: [
        // Natural/neural voices (Edge, Windows 11)
        "denise", "eloise", "vivienne", "brigitte", "celeste", "coralie", "jacqueline", "josephine", "yvette", "sylvie",
        // macOS / iOS
        "audrey", "aurelie", "marie", "amelie",
        // Chrome
        "google francais",
        // Windows desktop
        "hortense", "julie",
      ],
      male: [
        "thomas", "jacques", "nicolas", "henri", "alain", "claude", "jerome", "maurice", "yves", "remy", "antoine",
        "jean", "thierry", "paul", "daniel", "grandpa", "homme",
      ],
    },
    placeholder: "Écris en français…",
    cheer: "parfait !",
    legendSample: "je va",
    checks:
      "grammar, verb tense and mood (passé composé vs imparfait, subjunctive, conditional), the auxiliary avoir/être, past participle agreement, gender/number agreement, articles (including partitive du/de la/des), prepositions, elision (j', l', qu'), negation (ne… pas), spelling, missing or wrong accents (é, è, ê, à, â, ç, ô, î, û, ë), word order, vocabulary that is wrong or unnatural, and calques from English, Ukrainian or Russian",
    notes:
      "Ignore missing spaces before ? ! : ; and missing final periods and capitalization at the start of a message.",
    explanationExample: `"'Aller' is irregular in the present: 'je vais', not 'je va'."`,
    idiomExamples: `"il y a", "d'accord", "ça va", "tout à fait"`,
    wordExample: `"joues" → "you play" / "граєш" / "играешь"`,
  },
  pl: {
    native: "Polski",
    english: "Polish",
    ukGen: "польської",
    ukIns: "польською",
    ruGen: "польского",
    ruAdv: "по-польски",
    ruPrep: "польском",
    tutor: { name: "Zofia", nameUk: "Зофія", nameRu: "Зофья", from: "Kraków" },
    voice: {
      locale: "pl-PL",
      female: [
        // Natural/neural voices (Edge, Windows 11)
        "zofia", "agnieszka",
        // macOS / iOS
        "zosia", "ewa",
        // Chrome
        "google polski",
        // Windows desktop
        "paulina", "maja",
      ],
      male: ["marek", "krzysztof", "adam", "jacek", "jan", "grandpa", "mezczyzna"],
    },
    placeholder: "Pisz po polsku…",
    cheer: "świetnie!",
    legendSample: "ja jest",
    checks:
      "grammar, noun/adjective/pronoun case endings (including the genitive after negation and the case each preposition takes), verb conjugation, verb aspect (perfective vs imperfective), gender/number agreement (including masculine-personal plural forms), prepositions, spelling (ó/u, rz/ż, ch/h), missing or wrong diacritics (ą, ę, ć, ł, ń, ó, ś, ź, ż), word order, vocabulary that is wrong or unnatural, and calques and false friends from Ukrainian or Russian",
    notes:
      'Missing diacritics (e.g. "zolw" for "żółw") count as accent mistakes; ignore missing final periods and capitalization at the start of a message. Use the type "case" for wrong case endings.',
    explanationExample: `"After a negated verb the object goes into the genitive: 'nie mam czasu'."`,
    idiomExamples: `"na przykład", "w ogóle", "co słychać", "nie ma za co"`,
    wordExample: `"grasz" → "you play" / "граєш" / "играешь"`,
  },
};

export function isTargetLang(value: unknown): value is TargetLang {
  return typeof value === "string" && (TARGET_LANGS as readonly string[]).includes(value);
}
