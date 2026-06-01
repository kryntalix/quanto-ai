import path from "path";
import { prisma } from "../db";
import { generateScript } from "./script";
import { generateSpeech, pickDefaultVoice } from "./tts";
import { getBackgroundVideo } from "./stock";
import { generateSubtitles } from "./subtitles";
import { composeVideo, getAudioDuration } from "./compose";
import type { Background, VideoStyle } from "../types";

export interface RunPipelineArgs {
  videoId: string;
  topic: string;
  style: VideoStyle;
  background: Background;
  language: string;
  duration: number;
  voice?: string;
}

const STAGES = {
  script: 10,
  tts: 30,
  stock: 50,
  subtitles: 70,
  compose: 90,
  done: 100,
} as const;

async function updateProgress(
  videoId: string,
  stage: keyof typeof STAGES,
  patch: Record<string, unknown> = {}
) {
  await prisma.video.update({
    where: { id: videoId },
    data: { stage, progress: STAGES[stage], status: "processing", ...patch },
  });
}

/**
 * Run the full Quanto AI pipeline for a single video.
 * Updates DB at every stage so the frontend can poll progress.
 */
export async function runPipeline(args: RunPipelineArgs): Promise<void> {
  const workDir = path.join(process.cwd(), "public", "generated", args.videoId);
  const audioPath = path.join(workDir, "voice.mp3");
  const bgPath = path.join(workDir, "background.mp4");
  const subPath = path.join(workDir, "subs.ass");
  const outPath = path.join(workDir, "final.mp4");

  try {
    // 1. SCRIPT
    await updateProgress(args.videoId, "script");
    const script = await generateScript({
      topic: args.topic,
      style: args.style,
      language: args.language,
      duration: args.duration,
    });
    await prisma.video.update({
      where: { id: args.videoId },
      data: { scriptText: script.text, title: script.title },
    });

    // 2. TTS — Microsoft Edge TTS (free, language-aware default voice)
    await updateProgress(args.videoId, "tts");
    const voice = args.voice && args.voice !== "default" ? args.voice : pickDefaultVoice(args.language);
    const tts = await generateSpeech({
      text: script.text,
      voice,
      outputPath: audioPath,
    });

    // Get accurate duration via ffprobe (overrides estimate)
    const exactDuration = await getAudioDuration(audioPath).catch(() => tts.durationSec);

    await prisma.video.update({
      where: { id: args.videoId },
      data: { audioPath: `/generated/${args.videoId}/voice.mp3` },
    });

    // 3. STOCK / BACKGROUND
    await updateProgress(args.videoId, "stock");
    await getBackgroundVideo({
      background: args.background,
      outputPath: bgPath,
    });

    // 4. SUBTITLES
    await updateProgress(args.videoId, "subtitles");
    await generateSubtitles({
      audioPath,
      outputPath: subPath,
      format: "ass",
    });

    // 5. COMPOSE
    await updateProgress(args.videoId, "compose");
    const result = await composeVideo({
      backgroundVideo: bgPath,
      audio: audioPath,
      subtitleFile: subPath,
      outputPath: outPath,
      durationSec: exactDuration,
    });

    // 6. DONE
    await prisma.video.update({
      where: { id: args.videoId },
      data: {
        status: "completed",
        stage: "done",
        progress: 100,
        videoPath: `/generated/${args.videoId}/final.mp4`,
        thumbnail: `/generated/${args.videoId}/${path.basename(result.thumbnail)}`,
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`[pipeline] video=${args.videoId} failed:`, msg);
    await prisma.video.update({
      where: { id: args.videoId },
      data: { status: "failed", errorMsg: msg },
    });
    throw err;
  }
}
