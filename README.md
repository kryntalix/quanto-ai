# Quanto AI

> AI-powered short video generator — a self-hosted Revid.ai-style clone.
> Type a topic, get a ready-to-post 9:16 TikTok / Reels / Shorts in minutes.

## Features

- **AI script** — GPT-4o-mini generates hook-driven scripts in 4 styles:
  - Reddit Story · Top Facts · Would You Rather · Italian Brainrot
- **Realistic voice** — ElevenLabs Turbo v2.5 TTS in 30+ languages
- **Gameplay backgrounds** — Minecraft Parkour, Subway Surfers, GTA, Satisfying
  (local pre-uploaded library, with Pexels fallback)
- **Animated subtitles** — Whisper word-level timestamps + TikTok-style yellow
  pop-in `.ass` subtitles burned in via FFmpeg
- **Auto composition** — 1080x1920 9:16 MP4, audio mix, thumbnail
- **Live progress tracking** — every pipeline stage streamed to UI
- **Library** — browse, preview, download, delete

## Tech stack

- **Next.js 14** (App Router) + TypeScript + Tailwind
- **Prisma** + SQLite (swap to Postgres in `schema.prisma` for prod)
- **OpenAI** (GPT-4o-mini for scripts, Whisper for subs)
- **ElevenLabs** (TTS)
- **Pexels API** (stock footage fallback)
- **FFmpeg** via `fluent-ffmpeg` (composition + thumbnails)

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
       1. script.ts   (GPT)         -> progress 10
       2. tts.ts      (ElevenLabs)  -> progress 30
       3. stock.ts    (local/Pexels)-> progress 50
       4. subtitles.ts(Whisper)     -> progress 70
       5. compose.ts  (FFmpeg)      -> progress 90
       6. done                      -> progress 100

Frontend polls GET /api/jobs/:id every 2s.
```

## Project structure

```
quanto-ai/
├── app/
│   ├── api/
│   │   ├── generate/route.ts      # POST: start a job
│   │   ├── jobs/[id]/route.ts     # GET: poll progress
│   │   └── videos/[id]/route.ts   # GET / DELETE
│   ├── create/page.tsx            # Form UI
│   ├── library/page.tsx           # Grid of generations
│   ├── page.tsx                   # Landing
│   └── layout.tsx
├── components/
│   ├── video-form.tsx
│   ├── progress-tracker.tsx
│   └── video-library.tsx
├── lib/
│   ├── pipeline/
│   │   ├── script.ts
│   │   ├── tts.ts
│   │   ├── stock.ts
│   │   ├── subtitles.ts
│   │   ├── compose.ts
│   │   └── orchestrator.ts
│   ├── db.ts
│   ├── env.ts
│   ├── jobs.ts
│   └── types.ts
├── prisma/schema.prisma
└── public/
    ├── backgrounds/               # drop .mp4 gameplay here
    │   ├── minecraft_parkour/
    │   ├── subway_surfers/
    │   ├── gta_driving/
    │   └── satisfying/
    └── generated/                 # output (gitignored)
```

## Prerequisites

1. **Node.js 20+**
2. **FFmpeg installed and in PATH**
   - macOS: `brew install ffmpeg`
   - Ubuntu: `sudo apt install ffmpeg`
   - Windows: `winget install ffmpeg`
3. **API keys:**
   - [OpenAI](https://platform.openai.com/api-keys) — script + Whisper
   - [ElevenLabs](https://elevenlabs.io) — TTS
   - [Pexels](https://www.pexels.com/api/) — free stock fallback

## Setup

```bash
# 1. Install
npm install

# 2. Configure
cp .env.example .env
# Then edit .env and fill in your keys

# 3. Database
npx prisma db push

# 4. (Optional) Add gameplay backgrounds
mkdir -p public/backgrounds/minecraft_parkour
# Drop a few minecraft parkour .mp4 files inside.
# Repeat for subway_surfers, gta_driving, satisfying.
# If a folder is empty, Pexels fallback is used.

# 5. Run
npm run dev
```

Open <http://localhost:3000>.

## Adding gameplay backgrounds

The `getBackgroundVideo` helper looks in `public/backgrounds/<background>/`
first and picks a random `.mp4`/`.mov`/`.webm`.

For a real Revid.ai-quality library:

- 5-10 long Minecraft Parkour clips (10-30 minutes each, 1080p, vertical)
- Same for Subway Surfers and GTA
- The composer auto-loops & crops, so any aspect ratio works

> Make sure you have rights to the gameplay you upload. Many YouTube channels
> publish royalty-free Minecraft Parkour packs intended for this exact use case.

## Switching to Postgres + BullMQ (production)

1. `prisma/schema.prisma`: change provider to `"postgresql"` and update `DATABASE_URL`.
2. Replace `lib/jobs.ts` with a BullMQ producer; run `runPipeline` in a separate
   worker process. The interface (`enqueueJob({ videoId, ... })`) stays the same.
3. Move generated assets to S3 / Cloudflare R2 and store CDN URLs in `videoPath`.

## Roadmap

- [ ] Reddit auto-fetcher (r/AmItheAsshole real posts)
- [ ] Multiple voices per video (dialogue mode)
- [ ] AI character images (Flux) for Italian brainrot
- [ ] Brand-safe music library
- [ ] Scheduled posting to TikTok / YouTube Shorts API
- [ ] User auth + multi-tenant credits

## License

MIT
