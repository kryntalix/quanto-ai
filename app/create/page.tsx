import VideoForm from "@/components/video-form";

export default function CreatePage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <h1 className="text-3xl md:text-4xl font-bold mb-2">Create a video</h1>
      <p className="text-zinc-400 mb-8">
        Give it a topic and Quanto will handle the rest — script, voice, gameplay, subs.
      </p>
      <VideoForm />
    </div>
  );
}
