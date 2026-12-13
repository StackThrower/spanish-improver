"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Avatar } from "./Avatar";
import { Flashcards } from "./Flashcards";
import { HighlightedText } from "./HighlightedText";
import { LinkedReply } from "./LinkedReply";
import { MistakePopover } from "./MistakePopover";
import { Translator } from "./Translator";
import { useCards } from "@/lib/cards";
import { HELP_LANGS, isHelpLang, pick, uiStrings, type HelpLang, type Status } from "@/lib/i18n";
import { LANGUAGES, TARGET_LANGS, isTargetLang, type TargetLang } from "@/lib/languages";
import { LEVELS, type ChatEvent, type HistoryItem, type Level, type Mistake, type TutorTurn } from "@/lib/schema";
import { TOPICS, TOPIC_IDS, type TopicId } from "@/lib/topics";
import { useDictation, useTutorVoice } from "@/lib/useSpeech";

type View = "chat" | "cards" | "translate";

const HELP_LANG_LABELS: Record<HelpLang, string> = { en: "EN", uk: "UA", ru: "RU" };

type Entry =
  | { id: number; kind: "tutor"; turn: TutorTurn }
  | { id: number; kind: "student"; text: string; feedback?: TutorTurn };

/** A turn still being written, with the missing fields filled in so it can be shown. */
function fillTurn(turn: Partial<TutorTurn>): TutorTurn {
  return {
    mistakes: [],
    corrected_message: "",
    praise_en: "",
    praise_uk: "",
    praise_ru: "",
    reply: "",
    reply_en: "",
    reply_uk: "",
    reply_ru: "",
    reply_words: [],
    ...turn,
  };
}

/**
 * Ask the tutor for the next turn. The answer streams in: `onPartial` gets the fields finished
 * so far (the corrections first, then the reply, then the translations), and the promise
 * resolves with the whole turn.
 */
async function askTutor(
  language: TargetLang,
  level: Level,
  topic: TopicId,
  history: HistoryItem[],
  onPartial: (turn: Partial<TutorTurn>) => void,
  signal: AbortSignal,
): Promise<TutorTurn> {
  const res = await fetch("/api/chat", {
    method: "POST",
    signal,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ language, level, topic, history }),
  });
  if (res.status === 401) {
    window.location.href = "/login";
    throw new Error("Session expired");
  }
  if (!res.ok || !res.body) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || `HTTP ${res.status}`);
  }

  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (value) buffer += value;
    let newline: number;
    while ((newline = buffer.indexOf("\n")) !== -1) {
      const line = buffer.slice(0, newline).trim();
      buffer = buffer.slice(newline + 1);
      if (!line) continue;
      const event = JSON.parse(line) as ChatEvent;
      if (event.type === "partial") onPartial(event.turn);
      else if (event.type === "done") return event.turn;
      else throw new Error(event.error);
    }
    if (done) throw new Error("The connection to the tutor was interrupted. Please try again.");
  }
}

/** The turn as Claude sees it in the history; the word alignment is display-only, so it's left out. */
function historyContent(turn: TutorTurn): string {
  const { reply_words: _, ...rest } = turn;
  return JSON.stringify(rest);
}

export function Tutor() {
  const [lang, setLang] = useState<HelpLang>("en");
  const [target, setTarget] = useState<TargetLang>("es");
  const [level, setLevel] = useState<Level>("A2");
  const [voiceOn, setVoiceOn] = useState(true);
  const [prefsLoaded, setPrefsLoaded] = useState(false);

  // null until the student picks a topic; the conversation only starts after that.
  const [topic, setTopic] = useState<TopicId | null>(null);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [lastTurn, setLastTurn] = useState<TutorTurn | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [popover, setPopover] = useState<{ mistake: Mistake; anchor: HTMLElement } | null>(null);
  const [view, setView] = useState<View>("chat");
  const cardCount = useCards().filter((c) => c.target === target).length;

  const L = LANGUAGES[target];
  const t = uiStrings(lang, target);
  const hasMistakes = entries.some((e) => e.kind === "student" && !!e.feedback?.mistakes?.length);
  const nextId = useRef(0);
  const requestId = useRef(0); // ignore answers from a conversation that was restarted
  const inFlight = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const dictationBase = useRef("");

  const { talking, speak, stop } = useTutorVoice(voiceOn, level, L.voice);
  const dictation = useDictation(L.voice.locale, (text) => setInput(`${dictationBase.current} ${text}`.trim()));

  const status: Status = dictation.listening ? "listening" : talking ? "talking" : busy ? "thinking" : "idle";

  // Load saved preferences after mount (localStorage isn't available during server render).
  useEffect(() => {
    const savedLang = localStorage.getItem("helpLang");
    const savedLevel = localStorage.getItem("level");
    const savedTarget = localStorage.getItem("targetLang");
    if (isHelpLang(savedLang)) setLang(savedLang);
    if (isTargetLang(savedTarget)) setTarget(savedTarget);
    if (savedLevel && (LEVELS as readonly string[]).includes(savedLevel)) setLevel(savedLevel as Level);
    setVoiceOn(localStorage.getItem("voice") !== "off");
    const hash = window.location.hash.slice(1);
    if (hash === "cards" || hash === "translate") setView(hash);
    setPrefsLoaded(true);
  }, []);

  useEffect(() => {
    if (!prefsLoaded) return;
    localStorage.setItem("helpLang", lang);
    localStorage.setItem("level", level);
    localStorage.setItem("targetLang", target);
    localStorage.setItem("voice", voiceOn ? "on" : "off");
    document.documentElement.lang = lang;
  }, [lang, target, level, voiceOn, prefsLoaded]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [entries]);

  /**
   * Ask for the tutor's next turn and show it as it streams in: the tutor's bubble appears and
   * is spoken as soon as the reply is written, and fills in with the translations afterwards.
   * `onFeedback` receives the corrections of the student's message as soon as they're ready.
   * Returns the finished turn, or null if the conversation was restarted meanwhile.
   */
  async function runTurn(
    chosen: TopicId,
    nextHistory: HistoryItem[],
    onFeedback?: (turn: TutorTurn) => void,
  ): Promise<TutorTurn | null> {
    const rid = requestId.current;
    let tutorId: number | null = null;
    let spoken = false;

    const show = (partial: Partial<TutorTurn>) => {
      if (rid !== requestId.current) return;
      const turn = fillTurn(partial);
      if (onFeedback && partial.mistakes && partial.corrected_message !== undefined) onFeedback(turn);
      if (partial.reply === undefined) return;
      setLastTurn(turn);
      const id = tutorId;
      if (id === null) {
        tutorId = nextId.current++;
        setEntries((prev) => [...prev, { id: tutorId!, kind: "tutor", turn }]);
      } else {
        setEntries((prev) => prev.map((e) => (e.id === id && e.kind === "tutor" ? { ...e, turn } : e)));
      }
      if (!spoken) {
        spoken = true;
        speak(turn.reply);
      }
    };

    const controller = new AbortController();
    inFlight.current = controller;
    try {
      const turn = await askTutor(target, level, chosen, nextHistory, show, controller.signal);
      if (rid !== requestId.current) return null;
      show(turn);
      return turn;
    } catch (err) {
      if (rid === requestId.current && tutorId !== null) {
        // Take back a reply that was shown before the answer failed.
        const id = tutorId;
        stop();
        setEntries((prev) => prev.filter((e) => e.id !== id));
      }
      throw err;
    }
  }

  /** Drop the current conversation and go back to the topic picker. Nothing is sent to the tutor. */
  function reset() {
    requestId.current++; // ignore any answer still on its way
    inFlight.current?.abort(); // and stop the server from writing it
    stop();
    if (dictation.listening) dictation.toggle();
    setTopic(null);
    setEntries([]);
    setHistory([]);
    setLastTurn(null);
    setError(null);
    setPopover(null);
    setInput("");
    setBusy(false);
  }

  async function start(chosen: TopicId) {
    reset();
    const rid = requestId.current;
    setTopic(chosen);
    setBusy(true);
    try {
      const turn = await runTurn(chosen, []);
      if (turn) setHistory([{ role: "assistant", content: historyContent(turn) }]);
    } catch (err) {
      if (rid === requestId.current) {
        setLastTurn(null);
        setError((err as Error).message);
      }
    } finally {
      if (rid === requestId.current) setBusy(false);
    }
  }

  async function send() {
    const text = input.trim();
    if (!text || busy || !topic) return;
    const rid = requestId.current;
    const entryId = nextId.current++;
    const nextHistory: HistoryItem[] = [...history, { role: "user", content: text }];
    const previousTurn = lastTurn;

    stop();
    setInput("");
    setError(null);
    setEntries((prev) => [...prev, { id: entryId, kind: "student", text }]);
    setBusy(true);
    try {
      const turn = await runTurn(topic, nextHistory, (feedback) =>
        setEntries((prev) => prev.map((e) => (e.id === entryId && e.kind === "student" ? { ...e, feedback } : e))),
      );
      if (turn) setHistory([...nextHistory, { role: "assistant", content: historyContent(turn) }]);
    } catch (err) {
      if (rid !== requestId.current) return;
      // Drop the unanswered message and give the text back so the student can resend it.
      setEntries((prev) => prev.filter((e) => e.id !== entryId));
      setLastTurn(previousTurn);
      setInput(text);
      setError((err as Error).message);
    } finally {
      if (rid === requestId.current) setBusy(false);
    }
  }

  const closePopover = useCallback(() => setPopover(null), []);

  const switchView = (next: View) => {
    if (next === view) return;
    stop();
    if (dictation.listening) dictation.toggle();
    setPopover(null);
    setView(next);
    window.history.replaceState(null, "", next === "chat" ? window.location.pathname + window.location.search : `#${next}`);
  };

  return (
    <>
      <header className="topbar">
        <div className="brand">
          <h1>{t.title}</h1>
          <nav className="tabs" aria-label="Sections">
            <button type="button" className={view === "chat" ? "active" : ""} onClick={() => switchView("chat")}>
              💬 {t.chatTab}
            </button>
            <button type="button" className={view === "cards" ? "active" : ""} onClick={() => switchView("cards")}>
              🃏 {t.cardsTab}
              {cardCount > 0 && <span className="badge">{cardCount}</span>}
            </button>
            <button
              type="button"
              className={view === "translate" ? "active" : ""}
              onClick={() => switchView("translate")}
            >
              📰 {t.translateTab}
            </button>
          </nav>
        </div>
        <div className="controls">
          <label>
            <span>{t.learning}</span>
            <select
              value={target}
              onChange={(e) => {
                // A conversation belongs to one language, so switching drops it and asks for a topic again.
                reset();
                setTarget(e.target.value as TargetLang);
              }}
            >
              {TARGET_LANGS.map((l) => (
                <option key={l} value={l}>
                  {LANGUAGES[l].native}
                </option>
              ))}
            </select>
          </label>
          <label hidden={view !== "chat"}>
            <span>{t.level}</span>
            <select value={level} onChange={(e) => setLevel(e.target.value as Level)}>
              {LEVELS.map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
          </label>
          <div className="lang-toggle" role="group" aria-label="Help language">
            {HELP_LANGS.map((l) => (
              <button key={l} type="button" className={lang === l ? "active" : ""} onClick={() => setLang(l)}>
                {HELP_LANG_LABELS[l]}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="icon-btn"
            aria-pressed={voiceOn}
            title={t.voice}
            onClick={() => {
              if (voiceOn) stop();
              setVoiceOn(!voiceOn);
            }}
          >
            {voiceOn ? "🔊" : "🔇"}
          </button>
          <button type="button" className="text-btn" onClick={reset} hidden={view !== "chat" || !topic}>
            {t.restart}
          </button>
          <form method="post" action="/api/logout">
            <button type="submit" className="text-btn">
              {t.logout}
            </button>
          </form>
        </div>
      </header>

      {view === "cards" && (
        <main className="cards-main">
          <Flashcards lang={lang} target={target} />
        </main>
      )}

      {/* Hidden, not unmounted, so a translation keeps streaming in during a visit to another tab. */}
      <main className="translate-main" hidden={view !== "translate"}>
        <Translator lang={lang} target={target} level={level} active={view === "translate"} />
      </main>

      <main className="topics-main" hidden={view !== "chat" || topic !== null}>
        <h2>{t.topicTitle}</h2>
        <p className="topics-sub">{t.topicSubtitle}</p>
        <div className="topics-grid">
          {TOPIC_IDS.map((id) => (
            <button key={id} type="button" className="topic-card" onClick={() => start(id)}>
              <span className="topic-emoji" aria-hidden="true">
                {TOPICS[id].emoji}
              </span>
              <span>{TOPICS[id][lang]}</span>
            </button>
          ))}
        </div>
        <button
          type="button"
          className="chip topics-random"
          onClick={() => start(TOPIC_IDS[Math.floor(Math.random() * TOPIC_IDS.length)])}
        >
          {t.randomTopic}
        </button>
      </main>

      {/* Hidden, not unmounted, so the conversation survives a visit to the cards. */}
      <main className="layout" hidden={view !== "chat" || topic === null}>
        <section className="stage">
          <div className="avatar-card">
            <Avatar status={status} label={t.tutorRole} />
            <div className="avatar-name">
              <strong>{L.tutor.name}</strong>
              <span className="status">{t.status[status]}</span>
            </div>
          </div>

          <div className="speech" aria-live="polite">
            {lastTurn ? (
              <LinkedReply
                turn={lastTurn}
                lang={lang}
                target={target}
                srcClass="speech-es"
                trClass="speech-tr"
                speak={speak}
              />
            ) : (
              <p className="speech-es">…</p>
            )}
            {lastTurn && (
              <button type="button" className="text-btn" onClick={() => speak(lastTurn.reply)}>
                {t.replay}
              </button>
            )}
          </div>
        </section>

        <section className="conversation">
          {topic && (
            <div className="topic-bar">
              <span>{t.topic}</span>
              <b>
                {TOPICS[topic].emoji} {TOPICS[topic][lang]}
              </b>
            </div>
          )}
          {hasMistakes && (
            <div className="legend">
              <span className="wavy" lang={target}>
                {L.legendSample}
              </span>
              <span>{t.legend}</span>
            </div>
          )}

          <ol className="transcript">
            {entries.map((entry) =>
              entry.kind === "tutor" ? (
                <li key={entry.id} className="msg tutor">
                  <div className="who">
                    <span>{L.tutor.name}</span>
                    <button type="button" className="play" onClick={() => speak(entry.turn.reply)}>
                      {t.play}
                    </button>
                  </div>
                  <LinkedReply
                    turn={entry.turn}
                    lang={lang}
                    target={target}
                    srcClass="text"
                    trClass="translation"
                    speak={speak}
                  />
                </li>
              ) : (
                <StudentEntry
                  key={entry.id}
                  text={entry.text}
                  feedback={entry.feedback}
                  lang={lang}
                  target={target}
                  openMistake={popover?.mistake ?? null}
                  onSelect={(mistake, anchor) =>
                    setPopover((cur) => (cur?.mistake === mistake ? null : { mistake, anchor }))
                  }
                />
              ),
            )}
          </ol>
          <div ref={bottomRef} />

          {error && <p className="error-note">⚠️ {error}</p>}

          <form
            className="composer"
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
          >
            {dictation.supported && (
              <button
                type="button"
                className={`icon-btn mic${dictation.listening ? " listening" : ""}`}
                title={t.mic}
                onClick={() => {
                  stop();
                  dictationBase.current = input;
                  dictation.toggle();
                }}
              >
                🎤
              </button>
            )}
            <textarea
              rows={2}
              value={input}
              placeholder={t.placeholder}
              lang={target}
              autoComplete="off"
              spellCheck={false}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  send();
                }
              }}
            />
            <button type="submit" className="send" disabled={busy || !input.trim()}>
              {t.send}
            </button>
          </form>
          <p className="hint">{t.hint}</p>
        </section>
      </main>

      {popover && (
        <MistakePopover
          mistake={popover.mistake}
          anchor={popover.anchor}
          lang={lang}
          target={target}
          onClose={closePopover}
        />
      )}
    </>
  );
}

function StudentEntry({
  text,
  feedback,
  lang,
  target,
  openMistake,
  onSelect,
}: {
  text: string;
  feedback?: TutorTurn;
  lang: HelpLang;
  target: TargetLang;
  openMistake: Mistake | null;
  onSelect: (mistake: Mistake, anchor: HTMLElement) => void;
}) {
  const t = uiStrings(lang, target);
  const mistakes = feedback?.mistakes ?? [];
  const rewrittenOnly =
    feedback && !mistakes.length && feedback.corrected_message && feedback.corrected_message.trim() !== text.trim();

  return (
    <li className="msg student">
      <div className="who">
        <span>{t.you}</span>
        {mistakes.length > 0 && <span className="count">{t.mistakesCount(mistakes.length)}</span>}
      </div>
      <HighlightedText text={text} target={target} mistakes={mistakes} openMistake={openMistake} onSelect={onSelect} />

      {!feedback && <div className="pending">{t.checking}</div>}

      {feedback && (
        <div className="feedback">
          {mistakes.length > 0 ? (
            <p className="corrected">
              {t.corrected} <b lang={target}>{feedback.corrected_message}</b>
            </p>
          ) : rewrittenOnly ? (
            <p className="corrected">
              {t.sayItInTarget} <b lang={target}>{feedback.corrected_message}</b>
            </p>
          ) : (
            <p className="perfect">{t.perfect}</p>
          )}
          {feedback.praise_en && <p className="praise">{pick(feedback, "praise", lang)}</p>}
        </div>
      )}
    </li>
  );
}
