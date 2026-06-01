import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const videos = await prisma.video.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      title: true,
      topic: true,
      style: true,
      background: true,
      status: true,
      progress: true,
      videoPath: true,
      thumbnail: true,
      duration: true,
      createdAt: true,
    },
  });
  return NextResponse.json({ videos });
}
