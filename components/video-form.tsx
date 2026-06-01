"use client";

import { useMemo, useState } from "react";
import { Wand2, Loader2 } from "lucide-react";
import ProgressTracker from "./progress-tracker";
import type { VideoStyle, Background } from "@/lib/types";

const STYLES: { value: VideoStyle; label: string; emoji: string; desc: string }[] = [
  { value: "reddit_story", label: "Reddit Story", emoji: "📖", desc: "First-person dramatic story" },
  { value: "top_facts", label: "Top Facts", emoji: "🤯", desc: "5 mind-blowing facts" },
  { value: "would_you_rather", label: "Would You Rather", emoji: "🤔", desc: "5 dilemmas with reveals" },
  { value: "italian_brainrot", label: "Italian Brainrot", emoji: "🍝", desc: "Surreal absurd character" },
];

const BACKGROUNDS: { value: Background; label: string; emoji: string }[] = [
  { value: "minecraft_parkour", label: "Minecraft Parkour", emoji: "⛏️" },
  { value: "subway_surfers", label: "Subway Surfers", emoji: "🛹" },
  { value: "gta_driving", label: "GTA Driving", emoji: "🚗" },
  { value: "satisfying", label: "Satisfying", emoji: "✨" },
];

const LANGUAGES = [
  { value: "en", label: "English" },
  { value: "uz", label: "O'zbekcha" },
  { value: "ru", label: "Русский" },
  { value: "es", label: "Español" },
  { value: "tr", label: "Türkçe" },
];

// Curated Edge TTS voices per language (free, no API key)
const VOICES: Record<string, { value: string; label: string }[]> = {
  en: [
    { value: "en-US-AriaNeural",   label: "Aria (US, female, warm)" },
    { value: "en-US-GuyNeural",    label: "Guy (US, male, casual)" },
    { value: "en-US-JennyNeural",  label: "Jenny (US, female, clear)" },
    { value: "en-US-DavisNeural",  label: "Davis (US, male, deep)" },
    { value: "en-GB-SoniaNeural",  label: "Sonia (UK, female)" },
    { value: "en-GB-RyanNeural",   label: "Ryan (UK, male)" },
  ],
  uz: [
    { value: "uz-UZ-MadinaNeural", label: "Madina (ayol)" },
    { value: "uz-UZ-SardorNeural", label: "Sardor (erkak)" },
  ],
  ru: [
    { value: "ru-RU-SvetlanaNeural", label: "Svetlana (jenshina)" },
    { value: "ru-RU-DmitryNeural",   label: "Dmitry (mujchina)" },
  ],
  es: [
    { value: "es-ES-ElviraNeural", label: "Elvira (Spain, female)" },
    { value: "es-MX-DaliaNeural",  label: "Dalia (Mexico, female)" },
    { value: "es-MX-JorgeNeural",  label: "Jorge (Mexico, male)" },
  ],
  tr: [
    { value: "tr-TR-EmelNeural",   label: "Emel (kadın)" },
    { value: "tr-TR-AhmetNeural",  label: "Ahmet (erkek)" },
  ],
};

export default function VideoForm() {
  const [topic, setTopic] = useState("");
  const [style, setStyle] = useState<VideoStyle>("reddit_story");
  const [background, setBackground] = useState<Background>("minecraft_parkour");
  const [language, setLanguage] = useState("en");
  const [duration, setDuration] = useState(60);
  const [voice, setVoice] = useState<string>("default");
  const [submitting, setSubmitting] = useState(false);
  const [jobId, setJobId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const voiceOptions = useMemo(() => VOICES[language] ?? VOICES.en, [language]);

  function onLanguageChange(next: string) {
    setLanguage(next);
    setVoice("default");
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!topic.trim()) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic, style, background, language, duration, voice }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? `HTTP ${res.status}`);
      }
      const data = await res.json();
      setJobId(data.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to start generation");
    } finally {
      setSubmitting(false);
    }
  }

  if (jobId) {
    return <ProgressTracker jobId={jobId} onReset={() => setJobId(null)} />;
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      {/* Topic */}
      <div>
        <label className="label">What's the video about?</label>
        <textarea
          className="input min-h-[100px] resize-none"
          placeholder="e.g. AITA for refusing to give my brother my inheritance"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          maxLength={500}
          required
        />
        <div className="text-xs text-zinc-500 mt-1">{topic.length} / 500</div>
      </div>

      {/* Style */}
      <div>
        <label className="label">Style</label>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {STYLES.map((s) => (
            <button
              type="button"
              key={s.value}
              onClick={() => setStyle(s.value)}
              className={`text-left p-4 rounded-xl border transition ${
                style === s.value
                  ? "border-brand-500 bg-brand-500/10"
                  : "border-zinc-800 bg-zinc-900/50 hover:border-zinc-700"
              }`}
            >
              <div className="text-2xl mb-1">{s.emoji}</div>
              <div className="font-semibold text-sm">{s.label}</div>
              <div className="text-xs text-zinc-500 mt-1">{s.desc}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Background */}
      <div>
        <label className="label">Background gameplay</label>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {BACKGROUNDS.map((b) => (
            <button
              type="button"
              key={b.value}
              onClick={() => setBackground(b.value)}
              className={`p-4 rounded-xl border transition text-center ${
                background === b.value
                  ? "border-brand-500 bg-brand-500/10"
                  : "border-zinc-800 bg-zinc-900/50 hover:border-zinc-700"
              }`}
            >
              <div className="text-2xl mb-1">{b.emoji}</div>
              <div className="text-xs font-medium">{b.label}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Language + Voice */}
      <div className="grid md:grid-cols-2 gap-4">
        <div>
          <label className="label">Language</label>
          <select
            className="input"
            value={language}
            onChange={(e) => onLanguageChange(e.target.value)}
          >
            {LANGUAGES.map((l) => (
              <option key={l.value} value={l.value}>
                {l.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Voice (Edge TTS, free)</label>
          <select
            className="input"
            value={voice}
            onChange={(e) => setVoice(e.target.value)}
          >
            <option value="default">Auto (best for {language.toUpperCase()})</option>
            {voiceOptions.map((v) => (
              <option key={v.value} value={v.value}>
                {v.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Duration */}
      <div>
        <label className="label">Duration: {duration}s</label>
        <input
          type="range"
          min={15}
          max={120}
          step={5}
          value={duration}
          onChange={(e) => setDuration(Number(e.target.value))}
          className="w-full accent-brand-500"
        />
        <div className="flex justify-between text-xs text-zinc-500">
          <span>15s</span>
          <span>60s</span>
          <span>120s</span>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-950/40 border border-red-900 text-red-300 text-sm">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={submitting || !topic.trim()}
        className="btn-primary w-full text-base py-4"
      >
        {submitting ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" /> Starting...
          </>
        ) : (
          <>
            <Wand2 className="w-5 h-5" /> Generate video
          </>
        )}
      </button>
    </form>
  );
}
