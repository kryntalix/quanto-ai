import VideoLibrary from "@/components/video-library";

export const dynamic = "force-dynamic";

export default function LibraryPage() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-12">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold mb-1">Your library</h1>
          <p className="text-zinc-400">All videos you've generated.</p>
        </div>
      </div>
      <VideoLibrary />
    </div>
  );
}
