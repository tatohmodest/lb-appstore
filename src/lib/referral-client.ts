"use client";

const KEY = "lbstore:ref";

/** Remembers ?ref=CODE from a shared link until the visitor signs up. */
export function captureRef() {
  try {
    const ref = new URLSearchParams(window.location.search).get("ref");
    if (ref && /^[A-Za-z0-9]{4,20}$/.test(ref)) localStorage.setItem(KEY, ref.toUpperCase());
  } catch {}
}

export function getRef() {
  try {
    return localStorage.getItem(KEY) || undefined;
  } catch {
    return undefined;
  }
}
