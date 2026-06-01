# Quanto AI

> 100% free AI-powered short video generator (Revid.ai-style clone).
> Type a topic — get a TikTok / Reels / YouTube Shorts in minutes.

## Free stack

| Component | Service | Cost |
|-----------|---------|------|
| Script | **Groq** Llama 3.3 70B | Free (no card) |
| Subtitles | **Groq** Whisper Large v3 | Free |
| Voice | **Microsoft Edge TTS** | Free, no API key, unlimited |
| Stock footage | **Pexels** | Free |
| Database | **SQLite** | Free, local |
| Composition | **FFmpeg** | Free, local |

You only need **2 free API keys**: Groq and Pexels. No credit card.

## Features

- **AI script** in 4 styles: Reddit Story · Top Facts · Would You Rather · Italian Brainrot
- **400+ voices** in 140+ languages (including O'zbekcha, Russian, Turkish)
- **Gameplay backgrounds**: Minecraft Parkour, Subway Surfers, GTA, Satisfying
  (local pre-uploaded library + Pexels fallback)
- **Word-level animated subtitles** — Whisper timestamps + TikTok yellow `.ass` burned via FFmpeg
- **9:16 1080x1920 MP4** with thumbnail
- **Live progress UI** — every pipeline stage streamed to the client
- **Library** — preview, download, delete

## Tech stack

- **Next.js 14** (App Router) + TypeScript + Tailwind
- **Prisma** + SQLite (job tracking; swap to Postgres for prod)
- **Groq SDK** (`groq-sdk`) — script + Whisper
- **msedge-tts** — Microsoft Edge neural voices
- **Pexels API** — stock fallback
- **fluent-ffmpeg** — composition

## Architecture

```
User -> POST /api/generate
          |
          v
    Prisma (Video row, status=pending)
          |
          v
    in-memory job queue (lib/jobs.ts)
          |
          v
    orchestrator (lib/pipeline/orchestrator.ts)
       1. script.ts     (Groq Llama 3.3) -> 10%
       2. tts.ts        (Edge TTS)        -> 30%
       3. stock.ts      (local / Pexels)  -> 50%
       4. subtitles.ts  (Groq Whisper)    -> 70%
       5. compose.ts    (FFmpeg)          -> 90%
       6. done                            -> 100%

Frontend polls GET /api/jobs/:id every 2s.
```

## Prerequisites

1. **Node.js 20+**
2. **FFmpeg** in PATH
   - macOS: `brew install ffmpeg`
   - Ubuntu: `sudo apt install ffmpeg`
   - Windows: download from [ffmpeg.org](https://ffmpeg.org/download.html) and add to PATH
3. **Two free API keys:**
   - [console.groq.com](https://console.groq.com) — sign up, create API key (no credit card)
   - [pexels.com/api](https://www.pexels.com/api/) — sign up, copy key (unlimited free)

## Setup

```bash
git clone https://github.com/kryntalix/quanto-ai.git
cd quanto-ai
npm install
cp .env.example .env
# Edit .env: paste your GROQ_API_KEY and PEXELS_API_KEY
npx prisma db push
npm run dev
```

Open <http://localhost:3000> and create your first video.

## Voice options

Edge TTS provides 400+ neural voices for free, no API key required. Preset
language defaults are wired up in `lib/pipeline/tts.ts#pickDefaultVoice`. You
can override per request via the **Voice** dropdown in the create form, or
globally with `EDGE_TTS_VOICE` in `.env`.

A few favourites:

| Language | Voice | Style |
|----------|-------|-------|
| English | `en-US-AriaNeural` | Female, warm, conversational |
| English | `en-US-GuyNeural` | Male, casual |
| O'zbekcha | `uz-UZ-MadinaNeural` | Ayol, neytral |
| O'zbekcha | `uz-UZ-SardorNeural` | Erkak |
| Russian | `ru-RU-SvetlanaNeural` | Female |
| Turkish | `tr-TR-EmelNeural` | Female |

Full list: [Microsoft docs](https://learn.microsoft.com/azure/ai-services/speech-service/language-support).

## Adding gameplay backgrounds

Drop `.mp4` / `.mov` / `.webm` files into `public/backgrounds/<background>/`.
The pipeline picks one at random per generation, loops & crops it to 9:16
1080x1920, and burns subtitles on top. Empty folder → Pexels fallback.

## Switching to production

1. `prisma/schema.prisma`: provider `"postgresql"`, set Postgres `DATABASE_URL`.
2. Replace `lib/jobs.ts` with a BullMQ producer; run `runPipeline` in a
   separate worker. The interface (`enqueueJob({ videoId, ... })`) is unchanged.
3. Move `public/generated/` to S3 / Cloudflare R2 and store CDN URLs.

## Roadmap

- [ ] Reddit auto-fetcher (real posts from r/AmItheAsshole)
- [ ] Multi-voice dialogue (different speakers)
- [ ] AI character images (Flux) for Italian brainrot
- [ ] Royalty-free music library
- [ ] Scheduled posting to TikTok / YouTube Shorts
- [ ] Auth + multi-tenant credits

## License

MIT
