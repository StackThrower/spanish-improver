"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Avatar } from "./Avatar";
import { HighlightedText } from "./HighlightedText";
import { LinkedReply } from "./LinkedReply";
import { MistakePopover } from "./MistakePopover";
import { I18N, pick, type HelpLang, type Status } from "@/lib/i18n";
import { LEVELS, type HistoryItem, type Level, type Mistake, type TutorTurn } from "@/lib/schema";
import { useSpanishDictation, useSpanishVoice } from "@/lib/useSpeech";

type Entry =
  | { id: number; kind: "tutor"; turn: TutorTurn }
  | { id: number; kind: "student"; text: string; feedback?: TutorTurn };

async function askTutor(level: Level, history: HistoryItem[]): Promise<TutorTurn> {
  const res = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ level, history }),
  });
  if (res.status === 401) {
    window.location.href = "/login";
    throw new Error("Session expired");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data as TutorTurn;
}

/** The turn as Claude sees it in the history; the word alignment is display-only, so it's left out. */
function historyContent(turn: TutorTurn): string {
  const { reply_words: _, ...rest } = turn;
  return JSON.stringify(rest);
}

export function Tutor() {
  const [lang, setLang] = useState<HelpLang>("en");
  const [level, setLevel] = useState<Level>("A2");
  const [voiceOn, setVoiceOn] = useState(true);
  const [prefsLoaded, setPrefsLoaded] = useState(false);

  const [entries, setEntries] = useState<Entry[]>([]);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [lastTurn, setLastTurn] = useState<TutorTurn | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [popover, setPopover] = useState<{ mistake: Mistake; anchor: HTMLElement } | null>(null);

  const t = I18N[lang];
  const hasMistakes = entries.some((e) => e.kind === "student" && !!e.feedback?.mistakes?.length);
  const nextId = useRef(0);
  const requestId = useRef(0); // ignore answers from a conversation that was restarted
  const started = useRef(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const dictationBase = useRef("");

  const { talking, speak, stop } = useSpanishVoice(voiceOn, level);
  const dictation = useSpanishDictation((text) => setInput(`${dictationBase.current} ${text}`.trim()));

  const status: Status = dictation.listening ? "listening" : busy ? "thinking" : talking ? "talking" : "idle";

  // Load saved preferences after mount (localStorage isn't available during server render).
  useEffect(() => {
    const savedLang = localStorage.getItem("helpLang");
    const savedLevel = localStorage.getItem("level");
    if (savedLang === "en" || savedLang === "uk") setLang(savedLang);
    if (savedLevel && (LEVELS as readonly string[]).includes(savedLevel)) setLevel(savedLevel as Level);
    setVoiceOn(localStorage.getItem("voice") !== "off");
    setPrefsLoaded(true);
  }, []);

  useEffect(() => {
    if (!prefsLoaded) return;
    localStorage.setItem("helpLang", lang);
    localStorage.setItem("level", level);
    localStorage.setItem("voice", voiceOn ? "on" : "off");
    document.documentElement.lang = lang;
  }, [lang, level, voiceOn, prefsLoaded]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [entries]);

  const showTutorTurn = useCallback(
    (turn: TutorTurn) => {
      setLastTurn(turn);
      setEntries((prev) => [...prev, { id: nextId.current++, kind: "tutor", turn }]);
      speak(turn.reply);
    },
    [speak],
  );

  const start = useCallback(async () => {
    const rid = ++requestId.current;
    stop();
    setEntries([]);
    setHistory([]);
    setLastTurn(null);
    setError(null);
    setPopover(null);
    setBusy(true);
    try {
      const turn = await askTutor(level, []);
      if (rid !== requestId.current) return;
      setHistory([{ role: "assistant", content: historyContent(turn) }]);
      showTutorTurn(turn);
    } catch (err) {
      if (rid === requestId.current) setError((err as Error).message);
    } finally {
      if (rid === requestId.current) setBusy(false);
    }
  }, [level, showTutorTurn, stop]);

  useEffect(() => {
    if (prefsLoaded && !started.current) {
      started.current = true;
      start();
    }
  }, [prefsLoaded, start]);

  async function send() {
    const text = input.trim();
    if (!text || busy) return;
    const rid = requestId.current;
    const entryId = nextId.current++;
    const nextHistory: HistoryItem[] = [...history, { role: "user", content: text }];

    stop();
    setInput("");
    setError(null);
    setEntries((prev) => [...prev, { id: entryId, kind: "student", text }]);
    setBusy(true);
    try {
      const turn = await askTutor(level, nextHistory);
      if (rid !== requestId.current) return;
      setEntries((prev) => prev.map((e) => (e.id === entryId && e.kind === "student" ? { ...e, feedback: turn } : e)));
      setHistory([...nextHistory, { role: "assistant", content: historyContent(turn) }]);
      showTutorTurn(turn);
    } catch (err) {
      if (rid !== requestId.current) return;
      // Drop the unanswered message and give the text back so the student can resend it.
      setEntries((prev) => prev.filter((e) => e.id !== entryId));
      setInput(text);
      setError((err as Error).message);
    } finally {
      if (rid === requestId.current) setBusy(false);
    }
  }

  const closePopover = useCallback(() => setPopover(null), []);

  return (
    <>
      <header className="topbar">
        <h1>Spanish Tutor</h1>
        <div className="controls">
          <label>
            <span>{t.level}</span>
            <select value={level} onChange={(e) => setLevel(e.target.value as Level)}>
              {LEVELS.map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
          </label>
          <div className="lang-toggle" role="group" aria-label="Help language">
            {(["en", "uk"] as const).map((l) => (
              <button key={l} type="button" className={lang === l ? "active" : ""} onClick={() => setLang(l)}>
                {l === "en" ? "EN" : "UA"}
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
          <button type="button" className="text-btn" onClick={start}>
            {t.restart}
          </button>
          <form method="post" action="/api/logout">
            <button type="submit" className="text-btn">
              {t.logout}
            </button>
          </form>
        </div>
      </header>

      <main className="layout">
        <section className="stage">
          <div className="avatar-card">
            <Avatar status={status} label={t.tutorRole} />
            <div className="avatar-name">
              <strong>Lucía</strong>
              <span className="status">{t.status[status]}</span>
            </div>
          </div>

          <div className="speech" aria-live="polite">
            {lastTurn ? (
              <LinkedReply turn={lastTurn} lang={lang} esClass="speech-es" trClass="speech-tr" />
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
          {hasMistakes && (
            <div className="legend">
              <span className="wavy" lang="es">yo es</span>
              <span>{t.legend}</span>
            </div>
          )}

          <ol className="transcript">
            {entries.map((entry) =>
              entry.kind === "tutor" ? (
                <li key={entry.id} className="msg tutor">
                  <div className="who">
                    <span>Lucía</span>
                    <button type="button" className="play" onClick={() => speak(entry.turn.reply)}>
                      {t.play}
                    </button>
                  </div>
                  <LinkedReply turn={entry.turn} lang={lang} esClass="text" trClass="translation" />
                </li>
              ) : (
                <StudentEntry
                  key={entry.id}
                  text={entry.text}
                  feedback={entry.feedback}
                  lang={lang}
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
              lang="es"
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
        <MistakePopover mistake={popover.mistake} anchor={popover.anchor} lang={lang} onClose={closePopover} />
      )}
    </>
  );
}

function StudentEntry({
  text,
  feedback,
  lang,
  openMistake,
  onSelect,
}: {
  text: string;
  feedback?: TutorTurn;
  lang: HelpLang;
  openMistake: Mistake | null;
  onSelect: (mistake: Mistake, anchor: HTMLElement) => void;
}) {
  const t = I18N[lang];
  const mistakes = feedback?.mistakes ?? [];
  const rewrittenOnly =
    feedback && !mistakes.length && feedback.corrected_message && feedback.corrected_message.trim() !== text.trim();

  return (
    <li className="msg student">
      <div className="who">
        <span>{t.you}</span>
        {mistakes.length > 0 && <span className="count">{t.mistakesCount(mistakes.length)}</span>}
      </div>
      <HighlightedText text={text} mistakes={mistakes} openMistake={openMistake} onSelect={onSelect} />

      {!feedback && <div className="pending">{t.checking}</div>}

      {feedback && (
        <div className="feedback">
          {mistakes.length > 0 ? (
            <p className="corrected">
              {t.corrected} <b lang="es">{feedback.corrected_message}</b>
            </p>
          ) : rewrittenOnly ? (
            <p className="corrected">
              {t.sayItInSpanish} <b lang="es">{feedback.corrected_message}</b>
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
