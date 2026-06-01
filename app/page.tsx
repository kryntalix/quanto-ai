import Link from "next/link";
import { Sparkles, Wand2, Mic, Video, Zap } from "lucide-react";

export default function HomePage() {
  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,_rgba(139,92,246,0.25),transparent_50%)]" />
        <div className="max-w-5xl mx-auto px-4 py-24 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-zinc-900 border border-zinc-800 text-sm text-zinc-400 mb-6">
            <Sparkles className="w-4 h-4 text-brand-500" />
            Powered by GPT-4o · ElevenLabs · Whisper
          </div>
          <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight mb-6">
            Generate viral{" "}
            <span className="bg-gradient-to-r from-brand-500 via-fuchsia-400 to-pink-400 bg-clip-text text-transparent">
              Shorts
            </span>{" "}
            in seconds
          </h1>
          <p className="text-zinc-400 text-lg max-w-2xl mx-auto mb-10">
            Just give it a topic. Quanto AI writes the script, voices it,
            adds gameplay footage, animated subtitles, and exports a ready-to-post 9:16 video.
          </p>
          <div className="flex items-center justify-center gap-3">
            <Link href="/create" className="btn-primary">
              <Wand2 className="w-5 h-5" /> Create your first video
            </Link>
            <Link href="/library" className="btn-ghost border border-zinc-800">
              View library
            </Link>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-6xl mx-auto px-4 py-16 grid md:grid-cols-3 gap-6">
        {[
          {
            icon: Wand2,
            title: "AI Script",
            desc: "Hook-driven Reddit stories, top facts, would-you-rather, Italian brainrot.",
          },
          {
            icon: Mic,
            title: "Realistic Voice",
            desc: "ElevenLabs Turbo TTS in 30+ languages with emotion and pacing.",
          },
          {
            icon: Video,
            title: "Auto Composition",
            desc: "Minecraft Parkour or Subway Surfers gameplay with animated word-by-word subs.",
          },
        ].map((f) => (
          <div key={f.title} className="card">
            <f.icon className="w-7 h-7 text-brand-500 mb-3" />
            <h3 className="font-semibold mb-1">{f.title}</h3>
            <p className="text-zinc-400 text-sm">{f.desc}</p>
          </div>
        ))}
      </section>

      {/* CTA */}
      <section className="max-w-4xl mx-auto px-4 py-16 text-center">
        <div className="card bg-gradient-to-br from-brand-600/20 to-fuchsia-600/10 border-brand-700/40">
          <Zap className="w-8 h-8 text-brand-500 mx-auto mb-3" />
          <h2 className="text-2xl font-bold mb-2">Ready to go viral?</h2>
          <p className="text-zinc-400 mb-6">Type a topic, click generate, post.</p>
          <Link href="/create" className="btn-primary">
            Start creating
          </Link>
        </div>
      </section>
    </div>
  );
}
