"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Level } from "./schema";
import { pickFemaleSpanishVoice, type VoiceChoice } from "./voices";

/** Text-to-speech in Spanish (female voice), with a talking flag that drives the avatar's mouth. */
export function useSpanishVoice(enabled: boolean, level: Level) {
  const [talking, setTalking] = useState(false);
  const voiceRef = useRef<VoiceChoice>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const pickVoice = () => {
      voiceRef.current = pickFemaleSpanishVoice(speechSynthesis.getVoices());
    };
    pickVoice();
    speechSynthesis.addEventListener("voiceschanged", pickVoice);
    return () => speechSynthesis.removeEventListener("voiceschanged", pickVoice);
  }, []);

  const stop = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (typeof window !== "undefined") window.speechSynthesis?.cancel();
    setTalking(false);
  }, []);

  /** Animate the mouth for about as long as the sentence would take to say. */
  const mime = useCallback((text: string) => {
    setTalking(true);
    timerRef.current = setTimeout(() => setTalking(false), Math.min(9000, 400 + text.length * 60));
  }, []);

  const speak = useCallback(
    (text: string) => {
      stop();
      if (!text) return;
      if (!enabled || !("speechSynthesis" in window)) return mime(text);
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "es-ES";
      const choice = voiceRef.current;
      if (choice) u.voice = choice.voice;
      u.rate = level === "A1" ? 0.82 : level === "A2" ? 0.9 : 1;
      // If no female Spanish voice is installed, raise the pitch so the voice sounds more feminine.
      u.pitch = choice?.female ? 1.05 : 1.35;
      u.onstart = () => setTalking(true);
      u.onend = () => setTalking(false);
      // Browsers block speech before the first click on the page; still animate the avatar.
      u.onerror = (e) => (e.error === "not-allowed" ? mime(text) : setTalking(false));
      speechSynthesis.speak(u);
    },
    [enabled, level, mime, stop],
  );

  useEffect(() => stop, [stop]);

  return { talking, speak, stop };
}

type RecognitionLike = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start(): void;
  stop(): void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
};

/** Speech-to-text in Spanish (Chrome, Edge, Safari). `supported` is false elsewhere. */
export function useSpanishDictation(onText: (text: string) => void) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const recRef = useRef<RecognitionLike | null>(null);
  const onTextRef = useRef(onText);
  onTextRef.current = onText;

  useEffect(() => {
    const w = window as unknown as { SpeechRecognition?: new () => RecognitionLike; webkitSpeechRecognition?: new () => RecognitionLike };
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = "es-ES";
    rec.interimResults = true;
    rec.continuous = false;
    rec.onresult = (e) => {
      let text = "";
      for (const result of Array.from(e.results)) text += result[0].transcript;
      onTextRef.current(text);
    };
    rec.onend = () => setListening(false);
    recRef.current = rec;
    setSupported(true);
    return () => rec.stop();
  }, []);

  const toggle = useCallback(() => {
    const rec = recRef.current;
    if (!rec) return;
    if (listening) return rec.stop();
    setListening(true);
    rec.start();
  }, [listening]);

  return { supported, listening, toggle };
}
