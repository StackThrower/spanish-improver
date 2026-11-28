"use client";

import { useMemo } from "react";
import { segmentText } from "@/lib/locate";
import type { TargetLang } from "@/lib/languages";
import type { Mistake } from "@/lib/schema";

type Props = {
  text: string;
  target: TargetLang;
  mistakes: Mistake[];
  openMistake: Mistake | null;
  onSelect: (mistake: Mistake, anchor: HTMLElement) => void;
};

/** The student's message with each mistake underlined and clickable. */
export function HighlightedText({ text, target, mistakes, openMistake, onSelect }: Props) {
  const segments = useMemo(() => segmentText(text, mistakes, target), [text, mistakes, target]);

  return (
    <div className="text" lang={target}>
      {segments.map((seg, i) =>
        seg.mistake ? (
          <span
            key={i}
            role="button"
            tabIndex={0}
            className={`mistake t-${seg.mistake.type}${openMistake === seg.mistake ? " open" : ""}`}
            aria-label={`${seg.text} → ${seg.mistake.correction}`}
            onClick={(e) => {
              e.stopPropagation();
              onSelect(seg.mistake!, e.currentTarget);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onSelect(seg.mistake!, e.currentTarget);
              }
            }}
          >
            {seg.text}
          </span>
        ) : (
          <span key={i}>{seg.text}</span>
        ),
      )}
    </div>
  );
}
