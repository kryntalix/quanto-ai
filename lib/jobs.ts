import { runPipeline, type RunPipelineArgs } from "./pipeline/orchestrator";

/**
 * Lightweight in-memory job runner.
 * For production swap with BullMQ + Redis (same enqueue interface).
 */

interface JobMeta {
  startedAt: number;
  promise: Promise<void>;
}

const jobs = new Map<string, JobMeta>();
const MAX_CONCURRENT = 2;
const queue: RunPipelineArgs[] = [];
let running = 0;

export function enqueueJob(args: RunPipelineArgs): void {
  queue.push(args);
  drain();
}

function drain() {
  while (running < MAX_CONCURRENT && queue.length > 0) {
    const args = queue.shift()!;
    running++;
    const promise = runPipeline(args)
      .catch((err) => {
        console.error(`[jobs] ${args.videoId} crashed:`, err);
      })
      .finally(() => {
        running--;
        jobs.delete(args.videoId);
        // continue draining
        setImmediate(drain);
      });
    jobs.set(args.videoId, { startedAt: Date.now(), promise });
  }
}

export function isJobRunning(videoId: string): boolean {
  return jobs.has(videoId);
}

export function getQueueDepth(): number {
  return queue.length + running;
}
