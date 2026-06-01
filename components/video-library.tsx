"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Download, Trash2, Loader2, Wand2, Clock } from "lucide-react";

interface VideoItem {
  id: string;
  title: string;
  topic: string;
  style: string;
  background: string;
  status: string;
  progress: number;
  videoPath: string | null;
  thumbnail: string | null;
  duration: number;
  createdAt: string;
}

export default function VideoLibrary() {
  const [videos, setVideos] = useState<VideoItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    try {
      const res = await fetch("/api/videos", { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setVideos(data.videos);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    }
  }

  useEffect(() => {
    load();
    const interval = setInterval(load, 5000);
    return () => clearInterval(interval);
  }, []);

  async function onDelete(id: string) {
    if (!confirm("Delete this video?")) return;
    await fetch(`/api/videos/${id}`, { method: "DELETE" });
    load();
  }

  if (error) {
    return <div className="card text-red-400">{error}</div>;
  }

  if (!videos) {
    return (
      <div className="card flex items-center gap-3">
        <Loader2 className="w-5 h-5 animate-spin text-brand-500" />
        Loading library…
      </div>
    );
  }

  if (videos.length === 0) {
    return (
      <div className="card text-center py-16">
        <Wand2 className="w-10 h-10 text-brand-500 mx-auto mb-3" />
        <h3 className="text-xl font-semibold mb-2">No videos yet</h3>
        <p className="text-zinc-400 mb-6">Start by generating your first short.</p>
        <Link href="/create" className="btn-primary">
          <Wand2 className="w-4 h-4" /> Create video
        </Link>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
      {videos.map((v) => (
        <VideoCard key={v.id} video={v} onDelete={onDelete} />
      ))}
    </div>
  );
}

function VideoCard({
  video,
  onDelete,
}: {
  video: VideoItem;
  onDelete: (id: string) => void;
}) {
  const isReady = video.status === "completed" && video.videoPath;

  return (
    <div className="rounded-xl bg-zinc-900/60 border border-zinc-800 overflow-hidden group">
      <div className="aspect-[9/16] bg-black relative">
        {isReady && video.videoPath ? (
          <video
            src={video.videoPath}
            poster={video.thumbnail ?? undefined}
            controls
            className="w-full h-full object-contain"
          />
        ) : video.status === "failed" ? (
          <div className="absolute inset-0 flex items-center justify-center text-red-400 text-sm">
            Failed
          </div>
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-zinc-400">
            <Loader2 className="w-6 h-6 animate-spin text-brand-500" />
            <span className="text-xs">{video.progress}%</span>
          </div>
        )}
      </div>
      <div className="p-3">
        <div className="font-medium text-sm line-clamp-2 mb-1">{video.title}</div>
        <div className="flex items-center gap-2 text-xs text-zinc-500 mb-3">
          <Clock className="w-3 h-3" />
          {video.duration}s · {video.style.replace(/_/g, " ")}
        </div>
        <div className="flex gap-2">
          {isReady && video.videoPath && (
            <a
              href={video.videoPath}
              download
              className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-500 text-white text-xs font-medium transition"
            >
              <Download className="w-3 h-3" /> Download
            </a>
          )}
          <button
            onClick={() => onDelete(video.id)}
            className="px-2 py-1.5 rounded-lg bg-zinc-800 hover:bg-red-900/50 text-zinc-400 hover:text-red-300 transition"
            aria-label="Delete"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      </div>
    </div>
  );
}
