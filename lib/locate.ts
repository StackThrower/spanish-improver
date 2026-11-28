import type { Mistake } from "./schema";

export type Segment = { text: string; mistake?: Mistake };

/**
 * Split the student's text into plain and mistaken segments.
 * Each mistake's `wrong` fragment is searched for in order (exact, then case-insensitive);
 * fragments that can't be found or overlap an earlier one are skipped.
 */
export function segmentText(text: string, mistakes: Mistake[], locale?: string): Segment[] {
  const lower = text.toLocaleLowerCase(locale);
  const ranges: { start: number; end: number; mistake: Mistake }[] = [];
  let cursor = 0;

  for (const mistake of mistakes) {
    const frag = mistake.wrong.trim();
    if (!frag) continue;
    const fragLower = frag.toLocaleLowerCase(locale);
    let idx = text.indexOf(frag, cursor);
    if (idx === -1) idx = lower.indexOf(fragLower, cursor);
    if (idx === -1) idx = lower.indexOf(fragLower);
    if (idx === -1) continue;
    const end = idx + frag.length;
    if (ranges.some((r) => idx < r.end && end > r.start)) continue;
    ranges.push({ start: idx, end, mistake });
    cursor = end;
  }

  ranges.sort((a, b) => a.start - b.start);
  const segments: Segment[] = [];
  let pos = 0;
  for (const r of ranges) {
    if (r.start > pos) segments.push({ text: text.slice(pos, r.start) });
    segments.push({ text: text.slice(r.start, r.end), mistake: r.mistake });
    pos = r.end;
  }
  if (pos < text.length) segments.push({ text: text.slice(pos) });
  return segments;
}
