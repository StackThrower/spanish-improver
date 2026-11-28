"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { pick, uiStrings, type HelpLang } from "@/lib/i18n";
import type { TargetLang } from "@/lib/languages";
import type { Mistake } from "@/lib/schema";

type Props = {
  mistake: Mistake;
  anchor: HTMLElement;
  lang: HelpLang;
  target: TargetLang;
  onClose: () => void;
};

/** Floating card under an underlined fragment: wrong → right, plus the rule. */
export function MistakePopover({ mistake, anchor, lang, target, onClose }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ top: -9999, left: 0 });

  useLayoutEffect(() => {
    const rect = anchor.getBoundingClientRect();
    const width = ref.current?.offsetWidth ?? 320;
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));
    setPos({ top: rect.bottom + 8, left });
  }, [anchor, mistake]);

  useLayoutEffect(() => {
    const close = (e: Event) => {
      if (e.type === "keydown" && (e as KeyboardEvent).key !== "Escape") return;
      if (e.type === "mousedown" && (ref.current?.contains(e.target as Node) || anchor.contains(e.target as Node))) return;
      onClose();
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    window.addEventListener("resize", close);
    window.addEventListener("scroll", close, true);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
      window.removeEventListener("resize", close);
      window.removeEventListener("scroll", close, true);
    };
  }, [anchor, onClose]);

  return (
    <div ref={ref} className="popover" role="dialog" style={{ top: pos.top, left: pos.left }}>
      <div className="type">{uiStrings(lang, target).types[mistake.type]}</div>
      <div className="fix" lang={target}>
        <s>{mistake.wrong}</s>
        {"  →  "}
        <b>{mistake.correction}</b>
      </div>
      <p>{pick(mistake, "explanation", lang)}</p>
    </div>
  );
}
