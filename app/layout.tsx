import type { Metadata } from "next";
import Link from "next/link";
import { Sparkles, Video, Library } from "lucide-react";
import LogoutButton from "@/components/logout-button";
import "./globals.css";

export const metadata: Metadata = {
  title: "Quanto AI — AI Short Video Generator",
  description: "Generate viral TikTok, Reels and Shorts with AI in seconds.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="min-h-screen flex flex-col">
          <header className="sticky top-0 z-40 backdrop-blur bg-black/40 border-b border-zinc-900">
            <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
              <Link href="/" className="flex items-center gap-2 font-bold text-lg">
                <Sparkles className="w-5 h-5 text-brand-500" />
                <span className="bg-gradient-to-r from-brand-500 to-fuchsia-400 bg-clip-text text-transparent">
                  Quanto AI
                </span>
              </Link>
              <nav className="flex items-center gap-1">
                <Link href="/create" className="btn-ghost">
                  <Video className="w-4 h-4" /> Create
                </Link>
                <Link href="/library" className="btn-ghost">
                  <Library className="w-4 h-4" /> Library
                </Link>
                <LogoutButton />
              </nav>
            </div>
          </header>

          <main className="flex-1">{children}</main>

          <footer className="border-t border-zinc-900 py-6 text-center text-zinc-500 text-sm">
            Quanto AI — Open-source AI video generator
          </footer>
        </div>
      </body>
    </html>
  );
}
