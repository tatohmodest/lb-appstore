"use client";

import { useEffect, useSyncExternalStore } from "react";

// Which apps the signed-in customer already has. Fetched once and shared by
// every Get button on the page; call refreshMyAccess() after signing in/out
// or after anything that changes access.

let slugs: string[] | null = null;
let loading = false;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

export async function refreshMyAccess() {
  // Lets other widgets (the sidebar account card) re-check who is signed in.
  window.dispatchEvent(new Event("lbstore:auth"));
  if (loading) return;
  loading = true;
  try {
    const res = await fetch("/api/me/access", { cache: "no-store" });
    slugs = (await res.json()).slugs ?? [];
  } catch {
    slugs = slugs ?? [];
  }
  loading = false;
  emit();
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

/** null until loaded, then the granted slugs. */
export function useMyAccess() {
  const value = useSyncExternalStore(subscribe, () => slugs, () => null);
  useEffect(() => {
    if (slugs === null) refreshMyAccess();
  }, []);
  return value;
}
