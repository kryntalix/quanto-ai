import axios from "axios";
import fs from "fs/promises";
import path from "path";
import { getEnv } from "../env";

const env = getEnv();

export interface TTSArgs {
  text: string;
  voiceId?: string;
  outputPath: string;
}

export interface TTSResult {
  audioPath: string;
  durationSec: number;
}

/**
 * Generate speech via ElevenLabs and save to disk as MP3.
 * Returns the local file path and approximate duration.
 */
export async function generateSpeech(args: TTSArgs): Promise<TTSResult> {
  const voiceId = args.voiceId ?? env.ELEVENLABS_VOICE_ID;
  const url = `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`;

  const response = await axios.post(
    url,
    {
      text: args.text,
      model_id: "eleven_turbo_v2_5",
      voice_settings: {
        stability: 0.5,
        similarity_boost: 0.75,
        style: 0.4,
        use_speaker_boost: true,
      },
    },
    {
      headers: {
        "xi-api-key": env.ELEVENLABS_API_KEY,
        "Content-Type": "application/json",
        Accept: "audio/mpeg",
      },
      responseType: "arraybuffer",
      timeout: 120_000,
    }
  );

  await fs.mkdir(path.dirname(args.outputPath), { recursive: true });
  await fs.writeFile(args.outputPath, Buffer.from(response.data));

  // Rough estimate: ~150 wpm spoken English. We refine later via ffprobe.
  const wordCount = args.text.split(/\s+/).length;
  const durationSec = Math.max(5, (wordCount / 150) * 60);

  return { audioPath: args.outputPath, durationSec };
}
