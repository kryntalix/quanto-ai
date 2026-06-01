import { z } from "zod";

const envSchema = z.object({
  OPENAI_API_KEY: z.string().min(1, "OPENAI_API_KEY is required"),
  ELEVENLABS_API_KEY: z.string().min(1, "ELEVENLABS_API_KEY is required"),
  ELEVENLABS_VOICE_ID: z.string().default("21m00Tcm4TlvDq8ikWAM"),
  PEXELS_API_KEY: z.string().min(1, "PEXELS_API_KEY is required"),
  // Optional: when set, the entire app is locked behind a password gate.
  // If empty/unset, the app is fully open (useful for local dev).
  APP_PASSWORD: z.string().optional(),
  DATABASE_URL: z.string().default("file:./dev.db"),
  NEXT_PUBLIC_APP_URL: z.string().default("http://localhost:3000"),
});

// Don't crash at import time during build — validate lazily
let cached: z.infer<typeof envSchema> | null = null;

export function getEnv() {
  if (cached) return cached;
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    console.warn(
      "[env] Missing or invalid environment variables:",
      parsed.error.flatten().fieldErrors
    );
    // Return a partial object so dev can still start without all keys
    cached = envSchema.partial().parse(process.env) as z.infer<typeof envSchema>;
    return cached;
  }
  cached = parsed.data;
  return cached;
}
