"use client";

import { useEffect, useRef, useState } from "react";
import { LinkedReply, type AlignedText } from "./LinkedReply";
import { translateStrings, type HelpLang } from "@/lib/i18n";
import { LANGUAGES, isTargetLang, type TargetLang } from "@/lib/languages";
import { MAX_TRANSLATE_CHARS, type Level, type Sentence, type TranslateEvent } from "@/lib/schema";
import { useTutorVoice } from "@/lib/useSpeech";

type Item = { key: string; text: AlignedText; newParagraph: boolean };
/** A translation of `source`, the text as it was when it was translated, in chunks translated side by side. */
type Result = { target: TargetLang; source: string; chunks: Item[][] };
/** What is saved in localStorage for each chunk. */
type SavedChunk = { source: string; sentences: Sentence[] };

const KEY = "translate:v1"; // the last finished translation
const TEXT_KEY = "translate:text";
/** Long texts are cut at paragraph breaks into chunks of about this many characters, translated in parallel. */
const CHUNK_CHARS = 500;
const PARALLEL = 6;
const SHOW_KEY = "translate:showTranslation";

const toItem = (s: Sentence, newParagraph: boolean, key: string): Item => ({
  key,
  newParagraph,
  text: { reply: s.source ?? "", reply_en: s.en ?? "", reply_uk: s.uk ?? "", reply_ru: s.ru ?? "", reply_words: s.words ?? [] },
});

/**
 * Which sentences start a new paragraph: those after a line break in the original text. Read from
 * the text itself, which is more reliable than the model's flag; the flag is the fallback for a
 * sentence that can't be found.
 */
function paragraphStarts(source: string, sentences: Sentence[]): boolean[] {
  let cursor = 0;
  return sentences.map((s, i) => {
    const head = (s.source ?? "").trim().slice(0, 24);
    const at = head ? source.indexOf(head, cursor) : -1;
    if (at === -1) return i === 0 || !!s.new_paragraph;
    const starts = i === 0 || source.slice(cursor, at).includes("\n");
    cursor = at + head.length;
    return starts;
  });
}

const toItems = (chunk: number, source: string, sentences: Sentence[]): Item[] => {
  const starts = paragraphStarts(source, sentences);
  return sentences.map((s, i) => toItem(s, starts[i], `${chunk}.${i}`));
};

/** Cut a text at paragraph breaks into chunks of about CHUNK_CHARS (a longer paragraph stays whole). */
function splitChunks(text: string): string[] {
  const chunks: string[] = [];
  let current = "";
  for (const para of text.split(/\n+/).filter((p) => p.trim())) {
    if (current && current.length + para.length > CHUNK_CHARS) {
      chunks.push(current);
      current = "";
    }
    current = current ? `${current}\n${para}` : para;
  }
  if (current) chunks.push(current);
  return chunks;
}

/** Run `task` for every index, at most `limit` at a time. */
async function inPool(count: number, limit: number, task: (i: number) => Promise<void>) {
  let next = 0;
  const worker = async () => {
    while (next < count) await task(next++);
  };
  await Promise.all(Array.from({ length: Math.min(limit, count) }, worker));
}

/** Split a text that hasn't been translated into sentences, to read it aloud one at a time. */
function splitSentences(text: string): string[] {
  return text.split(/(?<=[.!?…])\s+|\n+/).filter((p) => p.trim());
}

/** Group sentences into paragraphs. */
function paragraphs(items: Item[]): Item[][] {
  const groups: Item[][] = [];
  for (const item of items) {
    if (item.newParagraph || !groups.length) groups.push([]);
    groups[groups.length - 1].push(item);
  }
  return groups;
}

/**
 * Ask for a translation. The answer streams in: `onSentences` gets every sentence finished so far,
 * and the promise resolves with all of them.
 */
async function requestTranslation(
  language: TargetLang,
  text: string,
  onSentences: (sentences: Sentence[]) => void,
  signal: AbortSignal,
): Promise<Sentence[]> {
  const res = await fetch("/api/translate", {
    method: "POST",
    signal,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ language, text }),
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
      const event = JSON.parse(line) as TranslateEvent;
      if (event.type === "partial") onSentences(event.sentences);
      else if (event.type === "done") return event.sentences;
      else throw new Error(event.error);
    }
    if (done) throw new Error("The connection was interrupted. Please try again.");
  }
}

/**
 * The "translate" section: paste a text in the language being learned and read it with an
 * interlinear translation; every word can be tapped, heard and added to the flashcards.
 */
export function Translator({
  lang,
  target,
  level,
  active,
}: {
  lang: HelpLang;
  target: TargetLang;
  /** Sets how fast the text is read. */
  level: Level;
  /** False while another section is shown: reading aloud stops. */
  active: boolean;
}) {
  const s = translateStrings(lang, target);
  // Its own voice, always on like the flashcards': reading aloud is what the student asked for.
  const { talking, speak, stop } = useTutorVoice(true, level, LANGUAGES[target].voice);
  const [reading, setReading] = useState<string | null>(null); // key of the sentence being read
  const [text, setText] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showTranslation, setShowTranslation] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const inFlight = useRef<AbortController | null>(null);

  // Restore the last text and its translation after mount (localStorage isn't available during server render).
  useEffect(() => {
    try {
      setText(localStorage.getItem(TEXT_KEY) ?? "");
      const data = JSON.parse(localStorage.getItem(KEY) || "null");
      if (data && isTargetLang(data.target) && typeof data.source === "string" && Array.isArray(data.chunks)) {
        const chunks = (data.chunks as SavedChunk[]).filter((c) => c && Array.isArray(c.sentences));
        setResult({
          target: data.target,
          source: data.source,
          chunks: chunks.map((c, i) => toItems(i, c.source ?? "", c.sentences)),
        });
      }
    } catch {
      // ignore a corrupt entry
    }
    setShowTranslation(localStorage.getItem(SHOW_KEY) !== "off");
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) localStorage.setItem(TEXT_KEY, text);
  }, [loaded, text]);

  useEffect(() => {
    if (loaded) localStorage.setItem(SHOW_KEY, showTranslation ? "on" : "off");
  }, [loaded, showTranslation]);

  // A translation belongs to one language: stop one in progress when the language changes.
  useEffect(() => () => inFlight.current?.abort(), [target]);

  useEffect(() => {
    if (!active) stop();
  }, [active, stop]);
  useEffect(() => {
    if (!talking) setReading(null);
  }, [talking]);

  const trimmed = text.trim();
  const tooLong = text.length > MAX_TRANSLATE_CHARS;

  async function translate() {
    if (busy || !trimmed || tooLong) return;
    const controller = new AbortController();
    inFlight.current = controller;
    const language = target;
    const source = trimmed;
    const parts = splitChunks(source);
    // Keep the objects of sentences already shown, so a word the student has selected stays selected.
    const show = (chunk: number, sentences: Sentence[]) =>
      setResult((prev) => {
        if (!prev || prev.source !== source || prev.target !== language) return prev;
        const old = prev.chunks[chunk];
        const fresh = toItems(chunk, parts[chunk], sentences).map((item, i) => old[i] ?? item);
        return { ...prev, chunks: prev.chunks.map((c, i) => (i === chunk ? fresh : c)) };
      });

    stop();
    const done: (SavedChunk | undefined)[] = parts.map(() => undefined);
    localStorage.removeItem(KEY);
    setResult({ target: language, source, chunks: parts.map(() => []) });
    setError(null);
    setBusy(true);
    try {
      await inPool(parts.length, PARALLEL, async (i) => {
        if (controller.signal.aborted) return;
        try {
          const sentences = await requestTranslation(language, parts[i], (p) => show(i, p), controller.signal);
          done[i] = { source: parts[i], sentences };
          show(i, sentences);
        } catch (err) {
          // Keep translating the other chunks; say what went wrong.
          if (!controller.signal.aborted) setError((err as Error).message);
        }
      });
      // Save the translation up to the first chunk that failed, so what is restored has no gaps.
      const firstGap = done.findIndex((c) => !c);
      const chunks = firstGap === -1 ? done : done.slice(0, firstGap);
      if (chunks.length && !controller.signal.aborted) {
        localStorage.setItem(KEY, JSON.stringify({ target: language, source, chunks }));
      }
    } finally {
      if (inFlight.current === controller) {
        inFlight.current = null;
        setBusy(false);
      }
    }
  }

  function stopTranslating() {
    inFlight.current?.abort();
    inFlight.current = null;
    setBusy(false);
  }

  const items = result?.target === target ? result.chunks.flat() : [];
  // An English text has no English translation line: show Ukrainian instead.
  const trLang: HelpLang = target === "en" && lang === "en" ? "uk" : lang;
  // Read the translated sentences (and highlight each one) if they are of the text in the box.
  const readsTranslation = items.length > 0 && result?.source === trimmed;

  function listen() {
    if (talking) return stop();
    if (!readsTranslation) return speak(splitSentences(trimmed));
    const keys = items.map((item) => item.key);
    speak(
      items.map((item) => item.text.reply),
      (i) => setReading(i === null ? null : keys[i]),
    );
  }

  return (
    <section className="translate-view">
      <div className="translate-head">
        <h2>{s.title}</h2>
        <p className="topics-sub">{s.subtitle}</p>
      </div>

      <form
        className="translate-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (busy) stopTranslating();
          else translate();
        }}
      >
        <textarea
          rows={7}
          value={text}
          placeholder={s.placeholder}
          lang={target}
          spellCheck={false}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
              e.preventDefault();
              translate();
            }
          }}
        />
        <div className="translate-actions">
          <span className={`translate-count${tooLong ? " over" : ""}`}>
            {tooLong ? s.tooLong(MAX_TRANSLATE_CHARS) : s.count(text.length, MAX_TRANSLATE_CHARS)}
          </span>
          <button
            type="button"
            className={`chip listen${talking ? " on" : ""}`}
            disabled={!trimmed && !talking}
            onClick={listen}
          >
            {talking ? `⏹ ${s.stopListening}` : `🔊 ${s.listen}`}
          </button>
          <button
            type="button"
            className="text-btn"
            hidden={!text}
            onClick={() => {
              stop();
              stopTranslating();
              setText("");
              localStorage.removeItem(KEY);
              setResult(null);
              setError(null);
            }}
          >
            {s.clear}
          </button>
          <button type="submit" className="send" disabled={!busy && (!trimmed || tooLong)}>
            {busy ? s.stop : s.translate}
          </button>
        </div>
      </form>
      <p className="hint">{s.hint}</p>

      {error && <p className="error-note">⚠️ {error}</p>}

      {(items.length > 0 || busy) && (
        <article className="interlinear">
          <label className="check interlinear-toggle">
            <input type="checkbox" checked={showTranslation} onChange={(e) => setShowTranslation(e.target.checked)} />
            {s.showTranslation}
          </label>
          {paragraphs(items).map((group) => (
            <div key={group[0].key} className="il-paragraph">
              {group.map((item) => (
                <div key={item.key} className={`il-sentence${reading === item.key ? " reading" : ""}`}>
                  <button
                    type="button"
                    className="il-play"
                    title={s.listenSentence}
                    aria-label={s.listenSentence}
                    onClick={() =>
                      reading === item.key
                        ? stop()
                        : speak([item.text.reply], (i) => setReading(i === null ? null : item.key))
                    }
                  >
                    {reading === item.key ? "⏹" : "▶"}
                  </button>
                  <LinkedReply
                    turn={item.text}
                    lang={lang}
                    trLang={trLang}
                    target={target}
                    srcClass="il-src"
                    trClass={showTranslation ? "il-tr" : "il-tr concealed"}
                    speak={speak}
                  />
                </div>
              ))}
            </div>
          ))}
          {busy && <p className="pending">{s.translating}</p>}
        </article>
      )}
    </section>
  );
}
