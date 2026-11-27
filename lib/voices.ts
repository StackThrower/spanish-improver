/**
 * Picks a female Spanish voice for Lucía from whatever the browser/OS offers.
 * The Web Speech API doesn't report a voice's gender, so we rank by known voice names
 * (macOS/iOS, Chrome, Edge, Windows, Android).
 */

/** Known female voices, best first. Names are compared without accents and case. */
const FEMALE_RANKED: string[] = [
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
];

const MALE = [
  "jorge", "juan", "diego", "carlos", "eddy", "reed", "rocko", "grandpa", "alvaro", "pablo", "raul",
  "enrique", "jorge", "gonzalo", "arnau", "dario", "elias", "nil", "saul", "teo", "tomas", "jose", "jaime",
  "male", "hombre", "masculin",
];

const normalize = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

const hasWord = (name: string, word: string) =>
  new RegExp(`(^|[^a-z])${word}([^a-z]|$)`).test(name);

function femaleRank(name: string): number {
  if (/female|mujer|femenin|woman/.test(name)) return FEMALE_RANKED.length;
  const i = FEMALE_RANKED.findIndex((w) => hasWord(name, w));
  return i === -1 ? -1 : i;
}

export type VoiceChoice = { voice: SpeechSynthesisVoice; female: boolean } | null;

export function pickFemaleSpanishVoice(voices: SpeechSynthesisVoice[]): VoiceChoice {
  const spanish = voices.filter((v) => v.lang.toLowerCase().replace("_", "-").startsWith("es"));
  if (!spanish.length) return null;

  const score = (v: SpeechSynthesisVoice) => {
    const name = normalize(v.name);
    const rank = femaleRank(name);
    const isSpain = /^es-es/i.test(v.lang.replace("_", "-"));
    let s = 0;
    if (rank >= 0) s += 1000 - rank * 10;
    else if (MALE.some((w) => hasWord(name, w))) s -= 1000;
    if (isSpain) s += 5; // Lucía is from Madrid
    if (/natural|neural|online|premium|enhanced|mejorad/.test(name)) s += 3;
    return s;
  };

  const best = [...spanish].sort((a, b) => score(b) - score(a))[0];
  return { voice: best, female: femaleRank(normalize(best.name)) >= 0 };
}
