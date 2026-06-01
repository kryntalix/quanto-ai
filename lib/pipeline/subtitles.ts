import Groq from "groq-sdk";
import { toFile } from "groq-sdk/uploads";
import fs from "fs/promises";
import path from "path";
import { getEnv } from "../env";

const env = getEnv();
const groq = new Groq({ apiKey: env.GROQ_API_KEY });

export interface Word {
  word: string;
  start: number;
  end: number;
}

export interface SubtitleArgs {
  audioPath: string;
  outputPath: string; // .srt or .ass
  /** "ass" produces TikTok-style word-by-word styled subs; "srt" is plain */
  format?: "srt" | "ass";
}

export interface SubtitleResult {
  subtitlePath: string;
  words: Word[];
}

/**
 * Groq Whisper Large v3 — word-level timestamps -> styled .ass or plain .srt.
 * Free, ~10x faster than OpenAI Whisper.
 */
export async function generateSubtitles(args: SubtitleArgs): Promise<SubtitleResult> {
  const buf = await fs.readFile(args.audioPath);
  const file = await toFile(buf, path.basename(args.audioPath));

  const transcript = await groq.audio.transcriptions.create({
    file,
    model: "whisper-large-v3",
    response_format: "verbose_json",
    timestamp_granularities: ["word"],
  });

  // @ts-expect-error verbose_json includes words at runtime
  const rawWords: Array<{ word: string; start: number; end: number }> = transcript.words ?? [];
  const words: Word[] = rawWords.map((w) => ({
    word: w.word.trim(),
    start: w.start,
    end: w.end,
  }));

  const format = args.format ?? "ass";
  const content = format === "ass" ? buildAss(words) : buildSrt(words);
  await fs.mkdir(path.dirname(args.outputPath), { recursive: true });
  await fs.writeFile(args.outputPath, content, "utf8");

  return { subtitlePath: args.outputPath, words };
}

function fmtTimeSrt(t: number) {
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = Math.floor(t % 60);
  const ms = Math.floor((t - Math.floor(t)) * 1000);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")},${String(ms).padStart(3, "0")}`;
}

function fmtTimeAss(t: number) {
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = t % 60;
  return `${h}:${String(m).padStart(2, "0")}:${s.toFixed(2).padStart(5, "0")}`;
}

function buildSrt(words: Word[]): string {
  const chunks: Word[][] = [];
  for (let i = 0; i < words.length; i += 3) chunks.push(words.slice(i, i + 3));
  return chunks
    .map((chunk, i) => {
      const start = fmtTimeSrt(chunk[0].start);
      const end = fmtTimeSrt(chunk[chunk.length - 1].end);
      const text = chunk.map((w) => w.word).join(" ").toUpperCase();
      return `${i + 1}\n${start} --> ${end}\n${text}\n`;
    })
    .join("\n");
}

/** TikTok-style yellow word-by-word .ass subtitle */
function buildAss(words: Word[]): string {
  const header = `[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Bangers,110,&H0000FFFF,&H00FFFFFF,&H00000000,&H64000000,1,0,0,0,100,100,0,0,1,6,0,5,40,40,40,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;
  const events = words
    .map((w) => {
      const start = fmtTimeAss(w.start);
      const end = fmtTimeAss(w.end);
      const text = w.word.replace(/[{}\\]/g, "").toUpperCase();
      return `Dialogue: 0,${start},${end},Default,,0,0,0,,{\\fad(80,40)\\t(0,150,\\fscx115\\fscy115)}${text}`;
    })
    .join("\n");
  return header + events + "\n";
}
