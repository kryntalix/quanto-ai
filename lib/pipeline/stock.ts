import axios from "axios";
import fs from "fs/promises";
import path from "path";
import { getEnv } from "../env";
import type { Background } from "../types";

const env = getEnv();

const BACKGROUND_QUERIES: Record<Background, string[]> = {
  minecraft_parkour: ["minecraft parkour gameplay", "video game vertical"],
  subway_surfers: ["subway surfers gameplay", "running game"],
  gta_driving: ["car driving first person", "highway pov"],
  satisfying: ["satisfying clean", "soap cutting", "asmr satisfying"],
};

export interface StockArgs {
  background: Background;
  outputPath: string;
  /** Pre-uploaded local backgrounds folder (preferred over Pexels for gameplay) */
  localBackgroundsDir?: string;
}

export interface StockResult {
  videoPath: string;
  source: "local" | "pexels";
}

/**
 * Try local pre-uploaded gameplay first (Minecraft Parkour, Subway Surfers, etc.).
 * Fall back to Pexels stock for "satisfying" or when local is missing.
 */
export async function getBackgroundVideo(args: StockArgs): Promise<StockResult> {
  const localDir =
    args.localBackgroundsDir ?? path.join(process.cwd(), "public", "backgrounds", args.background);

  // 1. Try local pre-uploaded gameplay
  try {
    const files = await fs.readdir(localDir);
    const videoFiles = files.filter((f) => /\.(mp4|mov|webm)$/i.test(f));
    if (videoFiles.length > 0) {
      const random = videoFiles[Math.floor(Math.random() * videoFiles.length)];
      const src = path.join(localDir, random);
      await fs.mkdir(path.dirname(args.outputPath), { recursive: true });
      await fs.copyFile(src, args.outputPath);
      return { videoPath: args.outputPath, source: "local" };
    }
  } catch {
    // local folder missing — fall through to Pexels
  }

  // 2. Pexels fallback
  const queries = BACKGROUND_QUERIES[args.background];
  const query = queries[Math.floor(Math.random() * queries.length)];

  const search = await axios.get("https://api.pexels.com/videos/search", {
    headers: { Authorization: env.PEXELS_API_KEY },
    params: { query, per_page: 15, orientation: "portrait", size: "medium" },
    timeout: 30_000,
  });

  const videos = search.data.videos as Array<{ video_files: Array<{ link: string; quality: string; width: number; height: number }> }>;
  if (!videos?.length) throw new Error(`No Pexels videos found for query: ${query}`);

  const pick = videos[Math.floor(Math.random() * videos.length)];
  const file =
    pick.video_files.find((f) => f.quality === "hd" && f.height >= f.width) ??
    pick.video_files.find((f) => f.height >= f.width) ??
    pick.video_files[0];

  const dl = await axios.get(file.link, { responseType: "arraybuffer", timeout: 120_000 });
  await fs.mkdir(path.dirname(args.outputPath), { recursive: true });
  await fs.writeFile(args.outputPath, Buffer.from(dl.data));

  return { videoPath: args.outputPath, source: "pexels" };
}
