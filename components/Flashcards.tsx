"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  MAX_BOX,
  cardTranslation,
  imageQuery,
  isDue,
  removeCard,
  reviewCard,
  shuffle,
  updateCard,
  useCards,
  type Card,
} from "@/lib/cards";
import { linkSegments } from "@/lib/align";
import { cardStrings, type HelpLang } from "@/lib/i18n";
import { LANGUAGES, type TargetLang } from "@/lib/languages";
import { useTutorVoice } from "@/lib/useSpeech";

type Mode = "due" | "all";
type Session = { ids: string[]; pos: number };

/** Look up pictures for cards that have none yet (once per card per page load). */
function usePictures(card: Card | undefined) {
  const tried = useRef(new Set<string>());
  useEffect(() => {
    if (!card || card.images !== undefined || tried.current.has(card.id)) return;
    tried.current.add(card.id);
    const q = imageQuery(card);
    if (!q) return updateCard(card.id, { images: [], imageIdx: -1 });
    fetch(`/api/image?q=${encodeURIComponent(q)}`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(`HTTP ${res.status}`))))
      .then((data: { images?: string[] }) => {
        const images = data.images ?? [];
        updateCard(card.id, { images, imageIdx: images.length ? 0 : -1 });
      })
      .catch(() => {}); // try again on the next visit
  }, [card]);
}

/** The flashcards section: study cards of the current language, one at a time. */
export function Flashcards({ lang, target }: { lang: HelpLang; target: TargetLang }) {
  const all = useCards();
  const s = cardStrings(lang, target);
  const deck = useMemo(() => all.filter((c) => c.target === target), [all, target]);
  const dueCount = deck.filter((c) => isDue(c)).length;
  const { speak } = useTutorVoice(true, "A2", LANGUAGES[target].voice);

  const [mode, setMode] = useState<Mode>("all");
  const [shuffleOn, setShuffleOn] = useState(true);
  const [reverse, setReverse] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const [session, setSession] = useState<Session | null>(null);

  useEffect(() => {
    setShuffleOn(localStorage.getItem("cards:shuffle") !== "off");
    setReverse(localStorage.getItem("cards:reverse") === "on");
    if (localStorage.getItem("cards:mode") === "due") setMode("due");
  }, []);

  const deckRef = useRef(deck);
  deckRef.current = deck;

  const build = useCallback(
    (m: Mode, mix: boolean) => {
      const now = Date.now();
      const order = (cards: Card[]) =>
        mix ? shuffle(cards) : [...cards].sort((a, b) => a.due - b.due || a.createdAt - b.createdAt);
      const due = deckRef.current.filter((c) => isDue(c, now));
      // "All" goes through the whole deck, due cards first; the rest are early reviews.
      const rest = m === "all" ? deckRef.current.filter((c) => !isDue(c, now)) : [];
      setSession({ ids: [...order(due), ...order(rest)].map((c) => c.id), pos: 0 });
      setFlipped(false);
    },
    [],
  );

  // A fresh round whenever the language, mode or shuffle setting changes.
  useEffect(() => build(mode, shuffleOn), [build, mode, shuffleOn, target]);

  // Cards deleted mid-round are skipped.
  const queue = useMemo(
    () => (session?.ids ?? []).map((id) => deck.find((c) => c.id === id)).filter((c): c is Card => !!c),
    [session, deck],
  );
  const pos = Math.min(session?.pos ?? 0, queue.length);
  const card = queue[pos] as Card | undefined;
  usePictures(card);

  const answer = useCallback(
    (knew: boolean) => {
      if (!card || !session) return;
      reviewCard(card.id, knew);
      setFlipped(false);
      setSession(() => {
        const ids = queue.map((c) => c.id);
        if (!knew) {
          // Show it again a few cards later in this round.
          ids.splice(pos, 1);
          ids.splice(Math.min(ids.length, pos + 5), 0, card.id);
          return { ids, pos };
        }
        return { ids, pos: pos + 1 };
      });
    },
    [card, session, queue, pos],
  );

  const say = useCallback(() => card && speak(card.word), [card, speak]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!card || (e.target as HTMLElement).closest("input, textarea, select, button, summary, a")) return;
      if (e.key === " ") {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (flipped && e.key === "ArrowRight") answer(true);
      else if (flipped && e.key === "ArrowLeft") answer(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [card, flipped, answer]);

  // Speak the word when it comes into view on the target-language side.
  const showsWord = reverse ? flipped : !flipped;
  useEffect(() => {
    if (card && showsWord) speak(card.word);
  }, [card?.id, showsWord]); // not on every card edit (e.g. pictures arriving)

  if (!deck.length) {
    return (
      <section className="cards-view">
        <p className="cards-empty">{s.empty}</p>
      </section>
    );
  }

  const image = card?.images?.[card.imageIdx ?? 0];
  const cycleImage = () => {
    if (!card?.images?.length) return;
    const idx = card.imageIdx ?? 0;
    updateCard(card.id, { imageIdx: idx + 1 >= card.images.length ? -1 : idx + 1 });
  };

  const wordFace = card && (
    <>
      <div className="flash-word" lang={target}>
        {card.word}
      </div>
      <button
        type="button"
        className="icon-btn"
        title={s.listen}
        onClick={(e) => {
          e.stopPropagation();
          say();
        }}
      >
        🔊
      </button>
    </>
  );
  const meaningFace = card && (
    <>
      <div className="flash-meaning" lang={lang}>
        {cardTranslation(card, lang)}
      </div>
      {card.context && (
        <p className="flash-context" lang={target}>
          {linkSegments(card.context, [card.word]).map((seg, i) =>
            seg.link === undefined ? <span key={i}>{seg.text}</span> : <b key={i}>{seg.text}</b>,
          )}
        </p>
      )}
    </>
  );

  return (
    <section className="cards-view">
      <div className="cards-toolbar">
        <span className="cards-summary">{s.summary(deck.length, dueCount)}</span>
        <div className="lang-toggle" role="group">
          {(["due", "all"] as const).map((m) => (
            <button
              key={m}
              type="button"
              className={mode === m ? "active" : ""}
              onClick={() => {
                setMode(m);
                localStorage.setItem("cards:mode", m);
              }}
            >
              {m === "due" ? s.modeDue : s.modeAll}
            </button>
          ))}
        </div>
        <label className="check">
          <input
            type="checkbox"
            checked={shuffleOn}
            onChange={(e) => {
              setShuffleOn(e.target.checked);
              localStorage.setItem("cards:shuffle", e.target.checked ? "on" : "off");
            }}
          />
          {s.shuffle}
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={reverse}
            onChange={(e) => {
              setReverse(e.target.checked);
              setFlipped(false);
              localStorage.setItem("cards:reverse", e.target.checked ? "on" : "off");
            }}
          />
          {s.reverse}
        </label>
        <button type="button" className="text-btn" onClick={() => build(mode, true)}>
          {s.reshuffle}
        </button>
      </div>

      {card ? (
        <>
          <div className="cards-progress">
            <span>{s.progress(pos + 1, queue.length)}</span>
            <span className="boxes" title={s.box(card.box)}>
              {Array.from({ length: MAX_BOX }, (_, i) => (i < card.box ? "●" : "○")).join("")}
            </span>
          </div>

          <div
            className={`flash${flipped ? " flipped" : ""}`}
            role="button"
            tabIndex={0}
            aria-label={s.showAnswer}
            onClick={() => setFlipped((f) => !f)}
          >
            <div className="flash-inner">
              <div className="flash-face front">
                {image && !reverse && (
                  <img
                    className="flash-img"
                    src={image}
                    alt=""
                    onError={cycleImage}
                    referrerPolicy="no-referrer"
                  />
                )}
                {reverse ? meaningFace : wordFace}
              </div>
              <div className="flash-face back">
                {image && reverse && (
                  <img className="flash-img" src={image} alt="" onError={cycleImage} referrerPolicy="no-referrer" />
                )}
                {reverse ? wordFace : meaningFace}
              </div>
            </div>
          </div>

          <div className="cards-actions">
            {flipped ? (
              <>
                <button type="button" className="again" onClick={() => answer(false)}>
                  {s.again}
                </button>
                <button type="button" className="know" onClick={() => answer(true)}>
                  {s.know}
                </button>
              </>
            ) : (
              <button type="button" className="send" onClick={() => setFlipped(true)}>
                {s.showAnswer}
              </button>
            )}
          </div>
          <div className="cards-meta">
            {!!card.images?.length && (
              <button type="button" className="text-btn" onClick={cycleImage}>
                🖼 {card.imageIdx !== -1 && (card.imageIdx ?? 0) + 1 >= card.images.length ? s.hideImage : s.nextImage}
              </button>
            )}
            <span className="hint">{s.hint}</span>
          </div>
        </>
      ) : (
        <div className="cards-done">
          <p>{queue.length ? s.done : s.caughtUp}</p>
          <div className="cards-actions">
            <button type="button" className="send" onClick={() => {
                if (mode === "all") return build("all", shuffleOn);
                setMode("all");
                localStorage.setItem("cards:mode", "all");
              }}>
              {mode === "all" ? s.startOver : s.practiceAll}
            </button>
          </div>
        </div>
      )}

      <details className="cards-list">
        <summary>{s.allCards(deck.length)}</summary>
        <ul>
          {deck.map((c) => (
            <li key={c.id}>
              <button type="button" className="icon-btn small" title={s.listen} onClick={() => speak(c.word)}>
                🔊
              </button>
              <b lang={target}>{c.word}</b>
              <span className="muted">— {cardTranslation(c, lang)}</span>
              <span className="boxes" title={s.box(c.box)}>
                {Array.from({ length: MAX_BOX }, (_, i) => (i < c.box ? "●" : "○")).join("")}
              </span>
              <button type="button" className="text-btn danger" onClick={() => removeCard(c.id)}>
                {s.delete}
              </button>
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
}
