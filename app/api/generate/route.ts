import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { enqueueJob } from "@/lib/jobs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  topic: z.string().min(3).max(500),
  style: z.enum(["reddit_story", "top_facts", "would_you_rather", "italian_brainrot"]),
  background: z.enum(["minecraft_parkour", "subway_surfers", "gta_driving", "satisfying"]),
  language: z.string().min(2).max(10).default("en"),
  duration: z.number().int().min(15).max(120).default(60),
  voice: z.string().optional(),
});

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 422 }
    );
  }

  const data = parsed.data;

  const video = await prisma.video.create({
    data: {
      title: data.topic.slice(0, 80),
      topic: data.topic,
      style: data.style,
      background: data.background,
      language: data.language,
      duration: data.duration,
      voice: data.voice ?? "default",
      status: "pending",
      progress: 0,
    },
  });

  enqueueJob({
    videoId: video.id,
    topic: data.topic,
    style: data.style,
    background: data.background,
    language: data.language,
    duration: data.duration,
    voice: data.voice,
  });

  return NextResponse.json({
    id: video.id,
    status: video.status,
    progress: 0,
  });
}
