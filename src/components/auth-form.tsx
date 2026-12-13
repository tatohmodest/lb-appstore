"use client";

import { useState } from "react";
import { getRef } from "@/lib/referral-client";
import { cn } from "@/lib/utils";

const input = "w-full rounded-xl bg-surface-2 px-4 py-3 outline-none focus:ring-2 focus:ring-brand/50";

/** Sign in / create account. Calls onDone after the session cookie is set. */
export function AuthForm({ onDone, initial = "signup" }: { onDone: () => void; initial?: "signup" | "login" }) {
  const [mode, setMode] = useState(initial);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const hasRef = !!getRef();

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setError("");
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    try {
      const res = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...f, ref: mode === "signup" ? getRef() : undefined }),
      });
      const data = await res.json().catch(() => ({}));
      if (data.ok) return onDone();
      setError(data.error || "Something went wrong");
    } catch {
      setError("Network error, try again");
    }
    setPending(false);
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-1 rounded-2xl bg-surface-2 p-1 text-[13px] font-medium">
        {(["signup", "login"] as const).map((m) => (
          <button type="button" key={m} onClick={() => (setMode(m), setError(""))} className={cn("rounded-xl py-2 transition", mode === m ? "bg-surface text-ink shadow-sm" : "text-muted")}>
            {m === "signup" ? "Create account" : "Sign in"}
          </button>
        ))}
      </div>
      {mode === "signup" && <input name="name" required placeholder="Your name" autoComplete="name" className={input} />}
      <input name="email" type="email" required placeholder="Email" autoComplete="email" className={input} />
      <input name="password" type="password" required minLength={mode === "signup" ? 8 : 1} placeholder={mode === "signup" ? "Password (8+ characters)" : "Password"} autoComplete={mode === "signup" ? "new-password" : "current-password"} className={input} />
      {mode === "signup" && hasRef && <p className="text-xs text-brand">You were invited by a friend, so you may get a discount on paid apps.</p>}
      {error && <p className="text-sm text-red-500">{error}</p>}
      <button disabled={pending} className="rounded-xl bg-ink py-3 font-semibold text-bg disabled:opacity-60">
        {pending ? "Please wait…" : mode === "signup" ? "Create account" : "Sign in"}
      </button>
    </form>
  );
}
