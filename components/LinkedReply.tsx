"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { linkSegments, type LinkedSegment } from "@/lib/align";
import { addCard, cardTranslation, findCard, removeCard, useCards } from "@/lib/cards";
import { pick, uiStrings, type HelpLang } from "@/lib/i18n";
import type { TargetLang } from "@/lib/languages";
import type { TutorTurn } from "@/lib/schema";

/** A text with its translations and word alignment: a tutor's reply, or a sentence being translated. */
export type AlignedText = Pick<TutorTurn, "reply" | "reply_en" | "reply_uk" | "reply_ru" | "reply_words">;

type Props = {
  turn: AlignedText;
  lang: HelpLang;
  /** Language of the translation line, if not the help language (e.g. Ukrainian when the text is English). */
  trLang?: HelpLang;
  target: TargetLang;
  /** Classes for the target-language line and the translation line. */
  srcClass: string;
  trClass: string;
  /** Say a word aloud in the target language. */
  speak?: (text: string) => void;
};

type Selection = { turn: AlignedText; link: number; top: number; left: number };

/**
 * A text (the tutor's reply, or a sentence being translated) and its translation, with every word clickable:
 * tapping a word on either side highlights its counterpart on the other
 * and opens a small menu to hear it or add it to the flashcards.
 */
export function LinkedReply({ turn, lang, trLang = lang, target, srcClass, trClass, speak }: Props) {
  const [selected, setSelected] = useState<Selection | null>(null);
  const active = selected?.turn === turn ? selected : null;
  const ref = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [menuLeft, setMenuLeft] = useState(0);
  const cards = useCards();
  const t = uiStrings(lang, target);

  const words = turn.reply_words ?? [];
  const translation = pick(turn, "reply", trLang);
  const src = useMemo(() => linkSegments(turn.reply, words.map((w) => w.word)), [turn.reply, words]);
  const tr = useMemo(() => linkSegments(translation, words.map((w) => w[trLang] ?? "")), [translation, words, trLang]);

  // Clear the highlight on a click elsewhere or on Escape.
  useEffect(() => {
    if (!active) return;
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

  // Keep the menu inside the reply's box.
  useLayoutEffect(() => {
    if (!active || !ref.current || !menuRef.current) return;
    const max = ref.current.clientWidth - menuRef.current.offsetWidth;
    setMenuLeft(Math.max(0, Math.min(active.left, max)));
  }, [active]);

  const toggle = (link: number, el: HTMLElement) => {
    if (active?.link === link) return setSelected(null);
    const box = ref.current!.getBoundingClientRect();
    const rect = el.getBoundingClientRect();
    setSelected({ turn, link, top: rect.bottom - box.top + 6, left: rect.left - box.left });
  };

  const render = (segments: LinkedSegment[], focusable: boolean) =>
    segments.map((seg, i) =>
      seg.link === undefined ? (
        <span key={i}>{seg.text}</span>
      ) : (
        <span
          key={i}
          className={`word${seg.link === active?.link ? " selected" : ""}`}
          role={focusable ? "button" : undefined}
          tabIndex={focusable ? 0 : undefined}
          aria-pressed={focusable ? seg.link === active?.link : undefined}
          onClick={(e) => toggle(seg.link!, e.currentTarget)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              toggle(seg.link!, e.currentTarget);
            }
          }}
        >
          {seg.text}
        </span>
      ),
    );

  const link = active ? words[active.link] : undefined;
  const meaning = link ? cardTranslation(link, trLang) : "";
  const card = link ? findCard(cards, target, link.word) : undefined;

  return (
    <div ref={ref} className="linked">
      <div className={srcClass} lang={target}>
        {render(src, true)}
      </div>
      {translation && (
        <div className={trClass} lang={trLang}>
          {render(tr, false)}
        </div>
      )}

      {active && link && (
        <div ref={menuRef} className="word-menu" role="dialog" style={{ top: active.top, left: menuLeft }}>
          <div className="word-menu-pair">
            <b lang={target}>{link.word}</b>
            {meaning && <span>— {meaning}</span>}
          </div>
          <div className="word-menu-actions">
            {speak && (
              <button type="button" className="icon-btn small" title={t.listen} onClick={() => speak(link.word)}>
                🔊
              </button>
            )}
            {card ? (
              <button type="button" className="chip on" title={t.removeCard} onClick={() => removeCard(card.id)}>
                {t.inCards}
              </button>
            ) : (
              <button
                type="button"
                className="chip"
                disabled={!meaning}
                onClick={() =>
                  addCard({
                    target,
                    word: link.word,
                    en: target === "en" ? "" : link.en,
                    uk: link.uk,
                    ru: link.ru ?? "",
                    context: turn.reply,
                  })
                }
              >
                {t.addCard}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
