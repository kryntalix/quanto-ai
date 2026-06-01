"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock, Loader2, Sparkles } from "lucide-react";

function LoginForm() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const params = useSearchParams();
  const from = params.get("from") || "/";

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? `HTTP ${res.status}`);
      }
      router.push(from);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4">
      <form onSubmit={onSubmit} className="card w-full max-w-md space-y-5">
        <div className="text-center">
          <div className="w-14 h-14 mx-auto mb-3 rounded-2xl bg-gradient-to-br from-brand-500/30 to-fuchsia-500/20 flex items-center justify-center">
            <Lock className="w-6 h-6 text-brand-500" />
          </div>
          <div className="flex items-center justify-center gap-2 text-zinc-400 text-sm mb-1">
            <Sparkles className="w-3.5 h-3.5 text-brand-500" />
            Quanto AI
          </div>
          <h1 className="text-2xl font-bold mb-1">Enter password</h1>
          <p className="text-zinc-400 text-sm">
            This instance is private. Enter the password to continue.
          </p>
        </div>

        <div>
          <label htmlFor="pw" className="label">Password</label>
          <input
            id="pw"
            type="password"
            className="input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            autoFocus
            required
          />
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-950/40 border border-red-900 text-red-300 text-sm">
            {error}
          </div>
        )}

        <button type="submit" disabled={loading || !password} className="btn-primary w-full">
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" /> Signing in...
            </>
          ) : (
            <>Sign in</>
          )}
        </button>
      </form>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="card mx-auto max-w-md mt-20 flex items-center gap-3">
          <Loader2 className="w-5 h-5 animate-spin text-brand-500" />
          <span className="text-zinc-400">Loading...</span>
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
