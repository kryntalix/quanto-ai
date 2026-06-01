import { z } from "zod";

const envSchema = z.object({
  // Groq — script (Llama 3.3) + subtitles (Whisper Large v3). Free.
  GROQ_API_KEY: z.string().min(1, "GROQ_API_KEY is required"),

  // Pexels — stock video fallback. Free.
  PEXELS_API_KEY: z.string().min(1, "PEXELS_API_KEY is required"),

  // Edge TTS default voice (no API key needed). 400+ voices, 140+ languages.
  // See: https://github.com/Migushthe2nd/MsEdgeTTS for full list.
  EDGE_TTS_VOICE: z.string().default("en-US-AriaNeural"),

  // Optional: when set, the entire app is locked behind a password gate.
  // If empty/unset, the app is fully open (useful for local dev).
  APP_PASSWORD: z.string().optional(),

  DATABASE_URL: z.string().default("file:./dev.db"),
  NEXT_PUBLIC_APP_URL: z.string().default("http://localhost:3000"),
});

let cached: z.infer<typeof envSchema> | null = null;

export function getEnv() {
  if (cached) return cached;
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    console.warn(
      "[env] Missing or invalid environment variables:",
      parsed.error.flatten().fieldErrors
    );
    cached = envSchema.partial().parse(process.env) as z.infer<typeof envSchema>;
    return cached;
  }
  cached = parsed.data;
  return cached;
}
