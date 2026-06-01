export type VideoStyle =
  | "reddit_story"
  | "top_facts"
  | "would_you_rather"
  | "italian_brainrot";

export type Background =
  | "minecraft_parkour"
  | "subway_surfers"
  | "gta_driving"
  | "satisfying";

export type JobStatus = "pending" | "processing" | "completed" | "failed";

export type PipelineStage =
  | "script"
  | "tts"
  | "stock"
  | "subtitles"
  | "compose"
  | "done";

export interface GenerateRequest {
  topic: string;
  style: VideoStyle;
  background: Background;
  language?: string;
  duration?: number;
  voice?: string;
}

export interface ScriptSegment {
  text: string;
  start: number;
  end: number;
}
