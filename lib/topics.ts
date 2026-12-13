/** Conversation topics the student picks before a conversation starts. */

export type Topic = {
  emoji: string;
  en: string;
  uk: string;
  ru: string;
  /** What the tutor is told about the topic (always English; the tutor still speaks the target language). */
  prompt: string;
};

export const TOPICS = {
  about_me: {
    emoji: "👋",
    en: "Getting to know each other",
    uk: "Знайомство",
    ru: "Знакомство",
    prompt: "getting to know each other: the student's name, where they live, what they do and what they like",
  },
  family: {
    emoji: "👨‍👩‍👧",
    en: "Family & friends",
    uk: "Родина й друзі",
    ru: "Семья и друзья",
    prompt: "the student's family and friends: who they are, what they are like, what they do together",
  },
  home: {
    emoji: "🏠",
    en: "Home & neighbourhood",
    uk: "Дім і район",
    ru: "Дом и район",
    prompt: "the student's home and neighbourhood: rooms, furniture, neighbours, what is nearby",
  },
  daily_routine: {
    emoji: "⏰",
    en: "Daily routine",
    uk: "Розпорядок дня",
    ru: "Распорядок дня",
    prompt: "the student's daily routine: mornings, evenings, weekdays and weekends",
  },
  food: {
    emoji: "🍳",
    en: "Food & cooking",
    uk: "Їжа та кулінарія",
    ru: "Еда и кулинария",
    prompt: "food and cooking: favourite dishes, recipes, what the student cooks and eats",
  },
  restaurant: {
    emoji: "☕",
    en: "At a café (role-play)",
    uk: "У кав'ярні (рольова гра)",
    ru: "В кафе (ролевая игра)",
    prompt:
      "a role-play at a café or restaurant: you are the waiter and the student is the customer ordering food and drinks, asking about the menu and paying",
  },
  shopping: {
    emoji: "🛍️",
    en: "Shopping & clothes",
    uk: "Покупки й одяг",
    ru: "Покупки и одежда",
    prompt: "shopping and clothes: what the student likes to buy and wear, sizes, prices, shops",
  },
  travel: {
    emoji: "✈️",
    en: "Travel & holidays",
    uk: "Подорожі",
    ru: "Путешествия",
    prompt: "travel and holidays: past trips, dream destinations, how the student likes to travel",
  },
  hotel: {
    emoji: "🏨",
    en: "Hotel & airport (role-play)",
    uk: "Готель і аеропорт (рольова гра)",
    ru: "Отель и аэропорт (ролевая игра)",
    prompt:
      "a role-play at a hotel reception or an airport check-in desk: you are the staff member and the student is the traveller checking in, asking questions and solving small problems",
  },
  directions: {
    emoji: "🗺️",
    en: "Getting around town",
    uk: "Як дістатися",
    ru: "Как добраться",
    prompt:
      "getting around a city: asking for and giving directions, public transport, tickets, places in town",
  },
  work: {
    emoji: "💼",
    en: "Work & career",
    uk: "Робота й кар'єра",
    ru: "Работа и карьера",
    prompt: "work and career: the student's job or the job they want, colleagues, a typical working day",
  },
  interview: {
    emoji: "🤝",
    en: "Job interview (role-play)",
    uk: "Співбесіда (рольова гра)",
    ru: "Собеседование (ролевая игра)",
    prompt:
      "a role-play of a job interview: you are the interviewer and the student is the candidate; ask about experience, skills and motivation",
  },
  studies: {
    emoji: "🎓",
    en: "School & studies",
    uk: "Навчання",
    ru: "Учёба",
    prompt: "school, university and learning: subjects, teachers, how the student studies languages",
  },
  sport: {
    emoji: "⚽",
    en: "Sport & fitness",
    uk: "Спорт і фітнес",
    ru: "Спорт и фитнес",
    prompt: "sport and fitness: sports the student plays or watches, exercise, favourite teams",
  },
  health: {
    emoji: "🩺",
    en: "Health & the doctor",
    uk: "Здоров'я та лікар",
    ru: "Здоровье и врач",
    prompt:
      "health: healthy habits, how the student feels, and a short role-play of a visit to the doctor or pharmacy when it fits",
  },
  movies: {
    emoji: "🎬",
    en: "Films & series",
    uk: "Фільми й серіали",
    ru: "Фильмы и сериалы",
    prompt: "films and TV series: what the student watches, favourite genres, actors, recommendations",
  },
  music: {
    emoji: "🎵",
    en: "Music",
    uk: "Музика",
    ru: "Музыка",
    prompt: "music: favourite artists and genres, concerts, instruments, songs in the language being learned",
  },
  books: {
    emoji: "📚",
    en: "Books & reading",
    uk: "Книжки",
    ru: "Книги",
    prompt: "books and reading: what the student reads, favourite authors and stories",
  },
  hobbies: {
    emoji: "🎨",
    en: "Hobbies & free time",
    uk: "Хобі й дозвілля",
    ru: "Хобби и досуг",
    prompt: "hobbies and free time: what the student does to relax, new hobbies they want to try",
  },
  technology: {
    emoji: "💻",
    en: "Technology & the internet",
    uk: "Технології та інтернет",
    ru: "Технологии и интернет",
    prompt: "technology: phones, apps, social media, the internet and how they change daily life",
  },
  animals: {
    emoji: "🐾",
    en: "Pets & animals",
    uk: "Тварини",
    ru: "Животные",
    prompt: "pets and animals: the student's pets or the pet they'd like, favourite animals, wildlife",
  },
  weather: {
    emoji: "🌦️",
    en: "Weather & seasons",
    uk: "Погода й пори року",
    ru: "Погода и времена года",
    prompt: "weather and seasons: today's weather, favourite season, what the student does in each season",
  },
  celebrations: {
    emoji: "🎉",
    en: "Holidays & traditions",
    uk: "Свята й традиції",
    ru: "Праздники и традиции",
    prompt:
      "holidays, festivals and traditions: how the student celebrates, and traditions in the countries where the language is spoken",
  },
  nature: {
    emoji: "🌍",
    en: "Nature & environment",
    uk: "Природа й довкілля",
    ru: "Природа и экология",
    prompt: "nature and the environment: favourite places in nature, ecology, what people can do to protect the planet",
  },
  future: {
    emoji: "🔮",
    en: "Dreams & future plans",
    uk: "Мрії та плани",
    ru: "Мечты и планы",
    prompt: "dreams and plans for the future: goals for this year, places to visit, what the student wants to learn",
  },
} satisfies Record<string, Topic>;

export type TopicId = keyof typeof TOPICS;
export const TOPIC_IDS = Object.keys(TOPICS) as [TopicId, ...TopicId[]];

export function isTopicId(value: unknown): value is TopicId {
  return typeof value === "string" && Object.hasOwn(TOPICS, value);
}
