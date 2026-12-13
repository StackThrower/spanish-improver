"use client";

import { useSyncExternalStore } from "react";
import type { HelpLang } from "./i18n";
import { isTargetLang, type TargetLang } from "./languages";

/**
 * Vocabulary flashcards, saved in this browser's localStorage (the server stays stateless).
 * Reviews follow a small Leitner scheme: "know it" moves a card up a box and pushes its next review out,
 * "again" sends it back to box 0.
 */
export type Card = {
  id: string;
  target: TargetLang;
  /** The word or expression in the language being learned. */
  word: string;
  en: string;
  uk: string;
  /** Missing on cards saved before Russian was added. */
  ru?: string;
  /** The tutor's sentence the word came from. */
  context?: string;
  createdAt: number;
  box: number;
  /** When the card is next due for review (ms since epoch). */
  due: number;
  /** Picture candidates; undefined until they have been looked up. */
  images?: string[];
  /** Which candidate is shown; -1 hides the picture. */
  imageIdx?: number;
};

const KEY = "cards:v1";
const DAY = 24 * 60 * 60 * 1000;
/** Days until the next review, by box. */
const INTERVALS = [0, 1, 3, 7, 14, 30];
export const MAX_BOX = INTERVALS.length - 1;

const EMPTY: Card[] = [];
let cache: { raw: string | null; cards: Card[] } = { raw: null, cards: EMPTY };
const listeners = new Set<() => void>();

function parse(raw: string | null): Card[] {
  if (!raw) return EMPTY;
  try {
    const data = JSON.parse(raw);
    if (!Array.isArray(data)) return EMPTY;
    return data.filter(
      (c): c is Card => c && typeof c.id === "string" && typeof c.word === "string" && isTargetLang(c.target),
    );
  } catch {
    return EMPTY;
  }
}

function getSnapshot(): Card[] {
  const raw = localStorage.getItem(KEY);
  if (raw !== cache.raw) cache = { raw, cards: parse(raw) };
  return cache.cards;
}

const getServerSnapshot = () => EMPTY;

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Keep other tabs in sync.
  const onStorage = (e: StorageEvent) => e.key === KEY && listener();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function save(cards: Card[]) {
  localStorage.setItem(KEY, JSON.stringify(cards));
  listeners.forEach((l) => l());
}

export function useCards(): Card[] {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/** Strip punctuation around a word ("¿Qué" → "Qué"), keeping inner apostrophes and hyphens. */
export function cleanWord(text: string): string {
  return text.trim().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
}

const sameWord = (a: string, b: string) => cleanWord(a).toLocaleLowerCase() === cleanWord(b).toLocaleLowerCase();

export function findCard(cards: Card[], target: TargetLang, word: string): Card | undefined {
  return cards.find((c) => c.target === target && sameWord(c.word, word));
}

const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export function addCard(input: {
  target: TargetLang;
  word: string;
  en: string;
  uk: string;
  ru: string;
  context?: string;
}) {
  const cards = getSnapshot();
  if (findCard(cards, input.target, input.word)) return;
  const now = Date.now();
  save([
    ...cards,
    {
      id: newId(),
      target: input.target,
      word: cleanWord(input.word),
      en: cleanWord(input.en),
      uk: cleanWord(input.uk),
      ru: cleanWord(input.ru),
      context: input.context,
      createdAt: now,
      box: 0,
      due: now,
    },
  ]);
}

export function removeCard(id: string) {
  save(getSnapshot().filter((c) => c.id !== id));
}

export function updateCard(id: string, patch: Partial<Omit<Card, "id">>) {
  save(getSnapshot().map((c) => (c.id === id ? { ...c, ...patch } : c)));
}

export function reviewCard(id: string, knew: boolean) {
  const card = getSnapshot().find((c) => c.id === id);
  if (!card) return;
  const now = Date.now();
  // Knowing a card reviewed ahead of schedule keeps its box, so practising the whole deck
  // doesn't push cards out for weeks; it only restarts the current interval.
  const box = !knew ? 0 : isDue(card, now) ? Math.min(MAX_BOX, card.box + 1) : card.box;
  updateCard(id, { box, due: now + INTERVALS[box] * DAY });
}

export const isDue = (card: Card, now = Date.now()) => card.due <= now;

/** Which translations to fall back to, in order, when the help language's one is missing. */
const FALLBACK: Record<HelpLang, HelpLang[]> = {
  en: ["en", "uk", "ru"],
  uk: ["uk", "ru", "en"],
  ru: ["ru", "uk", "en"],
};

/** The translation to show in the help language, falling back to the others. */
export function cardTranslation(card: Pick<Card, "en" | "uk" | "ru">, lang: HelpLang): string {
  return FALLBACK[lang].map((l) => card[l]).find(Boolean) ?? "";
}

/** An English search phrase for the card's picture. */
export function imageQuery(card: Card): string {
  const english = card.target === "en" ? card.word : card.en || card.word;
  return english.replace(/^(to|the|a|an)\s+/i, "").trim();
}

export function shuffle<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
