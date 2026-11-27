/** A piece of text; `link` is the index of the reply_words entry it belongs to. */
export type LinkedSegment = { text: string; link?: number };

const LETTER = /[\p{L}\p{N}]/u;

function isBoundary(text: string, start: number, end: number): boolean {
  return !LETTER.test(text[start - 1] ?? "") && !LETTER.test(text[end] ?? "");
}

/**
 * Find `frag` in `text` as a whole word/phrase that doesn't overlap a range already taken.
 * Prefers the first match at or after `from` (alignments mostly follow reading order),
 * then any earlier one; falls back to a non-whole-word match before giving up.
 */
function find(
  text: string,
  lower: string,
  frag: string,
  from: number,
  taken: { start: number; end: number }[],
): number {
  const needle = frag.toLocaleLowerCase();
  const free = (i: number) => !taken.some((r) => i < r.end && i + frag.length > r.start);
  const candidates: number[] = [];
  for (let i = lower.indexOf(needle); i !== -1; i = lower.indexOf(needle, i + 1)) {
    if (free(i)) candidates.push(i);
  }
  const whole = candidates.filter((i) => isBoundary(text, i, i + frag.length));
  for (const pool of [whole, candidates]) {
    const after = pool.find((i) => i >= from);
    if (after !== undefined) return after;
    if (pool.length) return pool[pool.length - 1];
  }
  return -1;
}

/**
 * Split `text` into segments, marking where each fragment of `frags` occurs.
 * Fragments that are empty or can't be found are left unmarked.
 */
export function linkSegments(text: string, frags: string[]): LinkedSegment[] {
  const lower = text.toLocaleLowerCase();
  const ranges: { start: number; end: number; link: number }[] = [];
  let cursor = 0;

  frags.forEach((raw, link) => {
    const frag = raw.trim();
    if (!frag) return;
    const start = find(text, lower, frag, cursor, ranges);
    if (start === -1) return;
    ranges.push({ start, end: start + frag.length, link });
    cursor = start + frag.length;
  });

  ranges.sort((a, b) => a.start - b.start);
  const segments: LinkedSegment[] = [];
  let pos = 0;
  for (const r of ranges) {
    if (r.start > pos) segments.push({ text: text.slice(pos, r.start) });
    segments.push({ text: text.slice(r.start, r.end), link: r.link });
    pos = r.end;
  }
  if (pos < text.length) segments.push({ text: text.slice(pos) });
  return segments;
}
