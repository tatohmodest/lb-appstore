"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Gift, UserRound } from "lucide-react";

type Me = { name: string; credits: number } | null | undefined;

/** Sidebar call to action: create an account, or show who is signed in. */
export function AccountChip() {
  const [me, setMe] = useState<Me>(undefined);
  useEffect(() => {
    let live = true;
    const load = () =>
      fetch("/api/me", { cache: "no-store" })
        .then((r) => r.json())
        .then((d) => live && setMe(d.user ?? null))
        .catch(() => live && setMe(null));
    load();
    window.addEventListener("lbstore:auth", load);
    return () => {
      live = false;
      window.removeEventListener("lbstore:auth", load);
    };
  }, []);

  if (me === undefined) return <div className="h-[84px] rounded-2xl bg-surface-2" />;
  if (me) {
    return (
      <Link href="/account" className="flex items-center gap-3 rounded-2xl bg-surface-2 p-3 transition hover:bg-surface-3">
        <span className="grid size-9 place-items-center rounded-full bg-brand text-sm font-bold text-white">{me.name.slice(0, 1).toUpperCase()}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold">{me.name}</span>
          <span className="flex items-center gap-1 text-xs text-muted"><Gift className="size-3" /> {me.credits} credits</span>
        </span>
      </Link>
    );
  }
  return (
    <div className="rounded-2xl bg-surface-2 p-3.5">
      <p className="flex items-center gap-1.5 text-sm font-semibold"><UserRound className="size-4 text-brand" /> Create your account</p>
      <p className="mt-0.5 text-xs text-muted">You need one to get apps.</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Link href="/account" className="rounded-xl bg-brand py-2 text-center text-[13px] font-semibold text-white">Sign up</Link>
        <Link href="/account" className="rounded-xl bg-surface py-2 text-center text-[13px] font-semibold">Sign in</Link>
      </div>
    </div>
  );
}
