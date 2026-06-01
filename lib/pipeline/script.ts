import OpenAI from "openai";
import { getEnv } from "../env";
import type { VideoStyle } from "../types";

const env = getEnv();
const openai = new OpenAI({ apiKey: env.OPENAI_API_KEY });

const STYLE_PROMPTS: Record<VideoStyle, (topic: string, lang: string, sec: number) => string> = {
  reddit_story: (topic, lang, sec) => `You are a viral TikTok scriptwriter specializing in Reddit-style stories.
Write a ${sec}-second first-person dramatic story (~${Math.floor(sec * 2.5)} words) about: "${topic}".
Rules:
- Open with a 3-second HOOK that creates instant curiosity ("You won't believe...", "POV:", etc.)
- Short, punchy sentences (TikTok TTS friendly)
- Add tension/conflict rising to a twist or cliffhanger
- Plain conversational language, no markdown, no stage directions
- Language: ${lang}
Output ONLY the spoken script, nothing else.`,

  top_facts: (topic, lang, sec) => `You write viral "Top facts" videos for TikTok and YouTube Shorts.
Write a ${sec}-second script with 5 mind-blowing facts about: "${topic}".
Rules:
- Hook (3s): an intriguing question
- Each fact ~8-10 seconds, save the most shocking for last
- Plain spoken language, no bullet points, no markdown
- Language: ${lang}
Output ONLY the spoken script.`,

  would_you_rather: (topic, lang, sec) => `You write viral "Would You Rather" TikTok videos.
Write a ${sec}-second script with 5 dilemmas around: "${topic}".
Format each: "Would you rather [A] or [B]? 3... 2... 1... [reveal + 1 sentence reaction]"
Plain spoken language. Language: ${lang}.
Output ONLY the spoken script.`,

  italian_brainrot: (topic, lang, sec) => `You write absurd "Italian brainrot" surreal scripts.
Invent a new surreal character (half ${topic}, half something absurd) with an Italian-sounding name.
Write a ${sec}-second rhythmic, slightly rhyming script about its bizarre life.
Mix Italian-English nonsense words. Plain spoken text. Language: ${lang}.
Output ONLY the spoken script.`,
};

export interface GenerateScriptArgs {
  topic: string;
  style: VideoStyle;
  language: string;
  duration: number;
}

export interface ScriptResult {
  text: string;
  title: string;
}

export async function generateScript(args: GenerateScriptArgs): Promise<ScriptResult> {
  const prompt = STYLE_PROMPTS[args.style](args.topic, args.language, args.duration);

  const completion = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      { role: "system", content: "You are a viral short-form video scriptwriter." },
      { role: "user", content: prompt },
    ],
    temperature: 0.9,
    max_tokens: 600,
  });

  const text = completion.choices[0]?.message?.content?.trim() ?? "";
  if (!text) throw new Error("Script generation returned empty result");

  // Generate a short title in parallel for the library
  const titleCompletion = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      { role: "system", content: "You write 3-6 word punchy video titles." },
      { role: "user", content: `Title for this video script:\n\n${text.slice(0, 400)}` },
    ],
    temperature: 0.7,
    max_tokens: 30,
  });
  const title = titleCompletion.choices[0]?.message?.content?.trim().replace(/^"|"$/g, "") ?? args.topic;

  return { text, title };
}
