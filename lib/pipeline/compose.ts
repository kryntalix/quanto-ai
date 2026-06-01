import ffmpeg from "fluent-ffmpeg";
import fs from "fs/promises";
import path from "path";

export interface ComposeArgs {
  backgroundVideo: string;
  audio: string;
  subtitleFile: string; // .ass preferred
  outputPath: string;
  /** target duration in seconds (audio length) */
  durationSec: number;
}

export interface ComposeResult {
  videoPath: string;
  thumbnail: string;
}

/**
 * Compose final 9:16 short:
 *  - Loop/trim background to audio length
 *  - Crop & scale to 1080x1920
 *  - Burn .ass subtitles
 *  - Mix narration audio (replaces background audio)
 *  - Generate thumbnail
 */
export function composeVideo(args: ComposeArgs): Promise<ComposeResult> {
  return new Promise(async (resolve, reject) => {
    await fs.mkdir(path.dirname(args.outputPath), { recursive: true });

    // Escape subtitle path for ffmpeg filter (Linux-style)
    const subEscaped = args.subtitleFile.replace(/\\/g, "/").replace(/:/g, "\\:");

    const command = ffmpeg()
      .input(args.backgroundVideo)
      .inputOptions(["-stream_loop", "-1"]) // loop bg if shorter than audio
      .input(args.audio)
      .complexFilter([
        // Crop center to 9:16 then scale to 1080x1920
        `[0:v]crop=ih*9/16:ih,scale=1080:1920,setsar=1[bg]`,
        // Burn subtitles
        `[bg]ass=${subEscaped}[v]`,
      ])
      .outputOptions([
        "-map", "[v]",
        "-map", "1:a",
        "-c:v", "libx264",
        "-preset", "veryfast",
        "-crf", "23",
        "-pix_fmt", "yuv420p",
        "-c:a", "aac",
        "-b:a", "192k",
        "-shortest",
        `-t`, args.durationSec.toFixed(2),
        "-movflags", "+faststart",
      ])
      .on("end", async () => {
        try {
          const thumb = await generateThumbnail(args.outputPath);
          resolve({ videoPath: args.outputPath, thumbnail: thumb });
        } catch (e) {
          reject(e);
        }
      })
      .on("error", (err) => reject(err))
      .save(args.outputPath);
  });
}

function generateThumbnail(videoPath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const thumbPath = videoPath.replace(/\.mp4$/i, ".jpg");
    ffmpeg(videoPath)
      .on("end", () => resolve(thumbPath))
      .on("error", (err) => reject(err))
      .screenshots({
        timestamps: ["1"],
        filename: path.basename(thumbPath),
        folder: path.dirname(thumbPath),
        size: "540x960",
      });
  });
}

/** Get exact audio duration via ffprobe */
export function getAudioDuration(audioPath: string): Promise<number> {
  return new Promise((resolve, reject) => {
    ffmpeg.ffprobe(audioPath, (err, data) => {
      if (err) return reject(err);
      const dur = data.format?.duration;
      if (typeof dur !== "number") return reject(new Error("Could not read audio duration"));
      resolve(dur);
    });
  });
}
