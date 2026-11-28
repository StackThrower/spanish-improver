/**
 * Picks a female voice for the tutor from whatever the browser/OS offers.
 * The Web Speech API doesn't report a voice's gender, so we rank by known voice names
 * (macOS/iOS, Chrome, Edge, Windows, Android), listed per language in `languages.ts`.
 */

import type { VoiceProfile } from "./languages";

const normalize = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ł/g, "l").toLowerCase();

const hasWord = (name: string, word: string) =>
  new RegExp(`(^|[^a-z])${word}([^a-z]|$)`).test(name);

const FEMALE_MARKER = /female|woman|mujer|femenin|femme|feminin|kobieta/;
const MALE_MARKER = ["male", "man", "hombre", "masculin", "homme", "mezczyzna"];

function femaleRank(name: string, ranked: string[]): number {
  if (FEMALE_MARKER.test(name)) return ranked.length;
  return ranked.findIndex((w) => hasWord(name, w));
}

export type VoiceChoice = { voice: SpeechSynthesisVoice; female: boolean } | null;

const langTag = (v: SpeechSynthesisVoice) => v.lang.toLowerCase().replace("_", "-");

export function pickFemaleVoice(voices: SpeechSynthesisVoice[], profile: VoiceProfile): VoiceChoice {
  const locale = profile.locale.toLowerCase();
  const prefix = locale.split("-")[0];
  const matching = voices.filter((v) => langTag(v).split("-")[0] === prefix);
  if (!matching.length) return null;

  const score = (v: SpeechSynthesisVoice) => {
    const name = normalize(v.name);
    const rank = femaleRank(name, profile.female);
    let s = 0;
    if (rank >= 0) s += 1000 - rank * 10;
    else if ([...profile.male, ...MALE_MARKER].some((w) => hasWord(name, w))) s -= 1000;
    if (langTag(v).startsWith(locale)) s += 5; // the tutor's home accent
    if (/natural|neural|online|premium|enhanced|mejorad/.test(name)) s += 3;
    return s;
  };

  const best = [...matching].sort((a, b) => score(b) - score(a))[0];
  return { voice: best, female: femaleRank(normalize(best.name), profile.female) >= 0 };
}
