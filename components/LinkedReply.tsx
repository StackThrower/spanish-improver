"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { linkSegments, type LinkedSegment } from "@/lib/align";
import { pick, type HelpLang } from "@/lib/i18n";
import type { TargetLang } from "@/lib/languages";
import type { TutorTurn } from "@/lib/schema";

type Props = {
  turn: TutorTurn;
  lang: HelpLang;
  target: TargetLang;
  /** Classes for the target-language line and the translation line. */
  srcClass: string;
  trClass: string;
};

/**
 * The tutor's reply and its translation, with every word clickable:
 * tapping a word on either side highlights its counterpart on the other.
 */
export function LinkedReply({ turn, lang, target, srcClass, trClass }: Props) {
  const [selected, setSelected] = useState<{ turn: TutorTurn; link: number } | null>(null);
  const active = selected?.turn === turn ? selected.link : null;
  const ref = useRef<HTMLDivElement>(null);

  const words = turn.reply_words ?? [];
  const translation = pick(turn, "reply", lang);
  const src = useMemo(() => linkSegments(turn.reply, words.map((w) => w.word)), [turn.reply, words]);
  const tr = useMemo(() => linkSegments(translation, words.map((w) => w[lang])), [translation, words, lang]);

  // Clear the highlight on a click elsewhere or on Escape.
  useEffect(() => {
    if (active === null) return;
    const clear = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)) {
        setSelected(null);
      }
    };
    document.addEventListener("mousedown", clear);
    document.addEventListener("keydown", clear);
    return () => {
      document.removeEventListener("mousedown", clear);
      document.removeEventListener("keydown", clear);
    };
  }, [active]);

  const toggle = (link: number) => setSelected(active === link ? null : { turn, link });

  const render = (segments: LinkedSegment[], focusable: boolean) =>
    segments.map((seg, i) =>
      seg.link === undefined ? (
        <span key={i}>{seg.text}</span>
      ) : (
        <span
          key={i}
          className={`word${seg.link === active ? " selected" : ""}`}
          role={focusable ? "button" : undefined}
          tabIndex={focusable ? 0 : undefined}
          aria-pressed={focusable ? seg.link === active : undefined}
          onClick={() => toggle(seg.link!)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              toggle(seg.link!);
            }
          }}
        >
          {seg.text}
        </span>
      ),
    );

  return (
    <div ref={ref} className="linked">
      <div className={srcClass} lang={target}>
        {render(src, true)}
      </div>
      {translation && (
        <div className={trClass} lang={lang}>
          {render(tr, false)}
        </div>
      )}
    </div>
  );
}
