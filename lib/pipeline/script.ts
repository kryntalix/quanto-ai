import Groq from "groq-sdk";
import { getEnv } from "../env";
import type { VideoStyle } from "../types";

const env = getEnv();
const groq = new Groq({ apiKey: env.GROQ_API_KEY });

// Groq's flagship Llama model — fast, free, high quality.
const MODEL = "llama-3.3-70b-versatile";

const STYLE_PROMPTS: Record<VideoStyle, (topic: string, lang: string, sec: number) => string> = {
  reddit_story: (topic, lang, sec) => `You are a viral TikTok scriptwriter specializing in Reddit-style stories.
Write a ${sec}-second first-person dramatic story (~${Math.floor(sec * 2.5)} words) about: "${topic}".
Rules:
- Open with a 3-second HOOK that creates instant curiosity ("You won't believe...", "POV:", etc.)
- Short, punchy sentences (TTS friendly)
- Add tension/conflict rising to a twist or cliffhanger
- Plain conversational language, no markdown, no stage directions, no quotation marks
- Language: ${lang}
Output ONLY the spoken script, nothing else.`,

  top_facts: (topic, lang, sec) => `You write viral "Top facts" videos for TikTok and YouTube Shorts.
Write a ${sec}-second script with 5 mind-blowing facts about: "${topic}".
Rules:
- Hook (3s): an intriguing question
- Each fact ~8-10 seconds, save the most shocking for last
- Plain spoken language, no bullet points, no markdown, no numbering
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

  const completion = await groq.chat.completions.create({
    model: MODEL,
    messages: [
      { role: "system", content: "You are a viral short-form video scriptwriter." },
      { role: "user", content: prompt },
    ],
    temperature: 0.9,
    max_tokens: 600,
  });

  const text = completion.choices[0]?.message?.content?.trim() ?? "";
  if (!text) throw new Error("Script generation returned empty result");

  // Strip leading/trailing quotes if Groq added them
  const cleanText = text.replace(/^["']|["']$/g, "");

  // Generate a short title for the library
  const titleCompletion = await groq.chat.completions.create({
    model: MODEL,
    messages: [
      { role: "system", content: "You write 3-6 word punchy video titles. No quotes." },
      { role: "user", content: `Title for this video script:\n\n${cleanText.slice(0, 400)}` },
    ],
    temperature: 0.7,
    max_tokens: 30,
  });
  const title =
    titleCompletion.choices[0]?.message?.content?.trim().replace(/^["']|["']$/g, "") ??
    args.topic.slice(0, 60);

  return { text: cleanText, title };
}
