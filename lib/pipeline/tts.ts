import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";
import fs from "fs/promises";
import { createWriteStream } from "fs";
import path from "path";
import { getEnv } from "../env";

const env = getEnv();

export interface TTSArgs {
  text: string;
  /** Edge TTS voice short name, e.g. "en-US-AriaNeural", "uz-UZ-MadinaNeural" */
  voice?: string;
  outputPath: string;
}

export interface TTSResult {
  audioPath: string;
  durationSec: number;
}

/**
 * Pick a sensible default voice based on the user's language preference.
 * Returns an Edge TTS short name.
 */
export function pickDefaultVoice(language: string): string {
  const lang = language.toLowerCase().slice(0, 2);
  switch (lang) {
    case "uz": return "uz-UZ-MadinaNeural";
    case "ru": return "ru-RU-SvetlanaNeural";
    case "tr": return "tr-TR-EmelNeural";
    case "es": return "es-ES-ElviraNeural";
    case "fr": return "fr-FR-DeniseNeural";
    case "de": return "de-DE-KatjaNeural";
    case "it": return "it-IT-ElsaNeural";
    case "pt": return "pt-BR-FranciscaNeural";
    case "ar": return "ar-SA-ZariyahNeural";
    case "hi": return "hi-IN-SwaraNeural";
    case "ja": return "ja-JP-NanamiNeural";
    case "ko": return "ko-KR-SunHiNeural";
    case "zh": return "zh-CN-XiaoxiaoNeural";
    default:   return env.EDGE_TTS_VOICE ?? "en-US-AriaNeural";
  }
}

/**
 * Generate speech via Microsoft Edge TTS and save to disk as MP3.
 * Free, unlimited, no API key required.
 */
export async function generateSpeech(args: TTSArgs): Promise<TTSResult> {
  const voice = args.voice ?? env.EDGE_TTS_VOICE ?? "en-US-AriaNeural";

  await fs.mkdir(path.dirname(args.outputPath), { recursive: true });

  const tts = new MsEdgeTTS();
  await tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);

  // Write audio stream to file
  await new Promise<void>((resolve, reject) => {
    const { audioStream } = tts.toStream(args.text);
    const fileStream = createWriteStream(args.outputPath);
    let settled = false;
    const onError = (err: unknown) => {
      if (settled) return;
      settled = true;
      fileStream.destroy();
      reject(err instanceof Error ? err : new Error(String(err)));
    };
    audioStream.on("data", (chunk: Buffer) => fileStream.write(chunk));
    audioStream.on("end", () => {
      fileStream.end(() => {
        if (settled) return;
        settled = true;
        resolve();
      });
    });
    audioStream.on("error", onError);
    fileStream.on("error", onError);
  });

  // Rough estimate; orchestrator overrides via ffprobe.
  const wordCount = args.text.split(/\s+/).filter(Boolean).length;
  const durationSec = Math.max(5, (wordCount / 150) * 60);

  return { audioPath: args.outputPath, durationSec };
}
