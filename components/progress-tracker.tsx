"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, AlertCircle, Loader2, Download, RotateCcw, Library } from "lucide-react";

interface JobState {
  id: string;
  title?: string;
  status: "pending" | "processing" | "completed" | "failed";
  progress: number;
  stage?: string | null;
  videoPath?: string | null;
  thumbnail?: string | null;
  scriptText?: string | null;
  errorMsg?: string | null;
}

const STAGE_LABELS: Record<string, string> = {
  script: "Writing the script with GPT-4o…",
  tts: "Generating realistic voice with ElevenLabs…",
  stock: "Fetching gameplay footage…",
  subtitles: "Transcribing word-level subtitles with Whisper…",
  compose: "Composing final 9:16 video with FFmpeg…",
  done: "Done!",
};

export default function ProgressTracker({
  jobId,
  onReset,
}: {
  jobId: string;
  onReset: () => void;
}) {
  const [job, setJob] = useState<JobState | null>(null);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;

    const poll = async () => {
      try {
        const res = await fetch(`/api/jobs/${jobId}`, { cache: "no-store" });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data: JobState = await res.json();
        if (cancelled) return;
        setJob(data);
        if (data.status === "processing" || data.status === "pending") {
          timer = setTimeout(poll, 2000);
        }
      } catch {
        if (!cancelled) timer = setTimeout(poll, 4000);
      }
    };
    poll();

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [jobId]);

  if (!job) {
    return (
      <div className="card flex items-center gap-3">
        <Loader2 className="w-5 h-5 animate-spin text-brand-500" />
        <span className="text-zinc-400">Connecting to job…</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            {job.status === "completed" ? (
              <CheckCircle2 className="w-6 h-6 text-emerald-500" />
            ) : job.status === "failed" ? (
              <AlertCircle className="w-6 h-6 text-red-500" />
            ) : (
              <Loader2 className="w-6 h-6 animate-spin text-brand-500" />
            )}
            <div>
              <div className="font-semibold">
                {job.status === "completed"
                  ? "Video ready"
                  : job.status === "failed"
                  ? "Generation failed"
                  : "Generating your video"}
              </div>
              <div className="text-sm text-zinc-400">
                {job.stage ? STAGE_LABELS[job.stage] ?? job.stage : "Queued…"}
              </div>
            </div>
          </div>
          <div className="text-2xl font-bold text-brand-500">{job.progress}%</div>
        </div>

        <div className="h-2 rounded-full bg-zinc-800 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-brand-500 to-fuchsia-500 transition-all duration-500"
            style={{ width: `${job.progress}%` }}
          />
        </div>

        {job.errorMsg && (
          <div className="mt-4 p-3 rounded-lg bg-red-950/40 border border-red-900 text-red-300 text-sm">
            {job.errorMsg}
          </div>
        )}
      </div>

      {/* Video preview */}
      {job.status === "completed" && job.videoPath && (
        <div className="card">
          <div className="flex flex-col md:flex-row gap-6">
            <video
              src={job.videoPath}
              controls
              poster={job.thumbnail ?? undefined}
              className="rounded-xl bg-black w-full md:w-72 aspect-[9/16] object-contain"
            />
            <div className="flex-1 space-y-4">
              {job.title && <h2 className="text-xl font-bold">{job.title}</h2>}
              {job.scriptText && (
                <div>
                  <div className="text-sm text-zinc-400 mb-1">Script</div>
                  <p className="text-sm text-zinc-300 leading-relaxed whitespace-pre-wrap line-clamp-[12]">
                    {job.scriptText}
                  </p>
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                <a href={job.videoPath} download className="btn-primary">
                  <Download className="w-4 h-4" /> Download MP4
                </a>
                <button onClick={onReset} className="btn-ghost border border-zinc-800">
                  <RotateCcw className="w-4 h-4" /> Create another
                </button>
                <Link href="/library" className="btn-ghost border border-zinc-800">
                  <Library className="w-4 h-4" /> Library
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {job.status === "failed" && (
        <button onClick={onReset} className="btn-primary">
          <RotateCcw className="w-4 h-4" /> Try again
        </button>
      )}
    </div>
  );
}
