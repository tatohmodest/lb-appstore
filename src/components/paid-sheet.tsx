"use client";

import { useCallback, useEffect, useState } from "react";
import { BadgeCheck, Clock, ExternalLink, Gift, Lock, MessageCircle } from "lucide-react";
import { AppIcon } from "./app-icon";
import { AuthForm } from "./auth-form";
import { InstallSheet, type InstallableApp } from "./install-sheet";
import { Sheet } from "./sheet";
import { WHATSAPP_NUMBER } from "@/lib/config";
import { formatPrice } from "@/lib/utils";
import { refreshMyAccess } from "@/lib/my-access";
import type { Platform } from "@/lib/platform";

type Access =
  | { state: "loading" }
  | { state: "granted"; url: string }
  | { state: "signed-out"; paid?: boolean; priceLabel?: string | null }
  | { state: "locked" | "pending"; priceLabel?: string | null; payUrl?: string | null; discountUrl?: string | null; discountLabel?: string | null; creditPrice?: number | null; credits: number; email: string }
  | { state: "missing" };

/** Gate for paid apps: sign in, pay, wait for approval, then the normal install sheet. */
export function PaidSheet({ app, open, onClose, platform }: { app: InstallableApp; open: boolean; onClose: () => void; platform: Platform }) {
  const [access, setAccess] = useState<Access>({ state: "loading" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [prevOpen, setPrevOpen] = useState(open);

  // Every time the sheet opens, forget the old answer so a stale "pay" screen never flashes.
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) setAccess({ state: "loading" });
  }

  const fetchAccess = useCallback(async (): Promise<Access | null> => {
    try {
      const res = await fetch(`/api/apps/${app.slug}/access`, { cache: "no-store" });
      return await res.json();
    } catch {
      return null;
    }
  }, [app.slug]);

  const load = useCallback(async () => {
    const a = await fetchAccess();
    if (a) {
      setAccess(a);
      refreshMyAccess();
    } else setError("Couldn't reach the store, try again");
  }, [fetchAccess]);

  useEffect(() => {
    if (!open) return;
    let live = true;
    fetchAccess().then((a) => {
      if (live && a) {
        setAccess(a);
        refreshMyAccess();
      }
    });
    return () => {
      live = false;
    };
  }, [open, fetchAccess]);

  async function post(path: string) {
    setBusy(true);
    setError("");
    const res = await fetch(`/api/apps/${app.slug}/${path}`, { method: "POST" });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!data.ok) setError(data.error || "Something went wrong");
    else await load();
  }

  // Opens WhatsApp with the screenshot message ready, and tells the studio they paid.
  function sendScreenshot(a: { email: string }) {
    const text = `Hello, I paid for ${app.name}${app.priceLabel ? ` (${formatPrice(app.priceLabel)})` : ""}. My account email is ${a.email}. Here is my payment screenshot.`;
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`, "_blank", "noopener");
    if (access.state === "locked") post("claim");
  }

  if (access.state === "granted") return <InstallSheet app={{ ...app, url: access.url }} open={open} onClose={onClose} platform={platform} />;

  return (
    <Sheet open={open} onClose={onClose} label={`Unlock ${app.name}`}>
      <div className="px-6 pt-10 pb-6 sm:pt-8">
        <div className="flex items-center gap-4">
          <AppIcon name={app.name} iconUrl={app.iconUrl} accentColor={app.accentColor} size={68} />
          <div className="min-w-0">
            <h2 className="truncate text-xl font-semibold tracking-tight">{app.name}</h2>
            <p className="truncate text-sm text-muted">{app.subtitle}</p>
            <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-brand">
              <BadgeCheck className="size-3.5" /> {app.paid ? formatPrice(app.priceLabel) || "Paid app" : "Free"}
            </p>
          </div>
        </div>

        <div className="mt-6">
          {access.state === "loading" && <div className="skeleton h-40 rounded-2xl" />}
          {access.state === "missing" && <p className="text-sm text-muted">This app is no longer available.</p>}

          {access.state === "signed-out" && (
            <>
              <p className="mb-4 flex items-start gap-2 text-sm text-muted">
                <Lock className="mt-0.5 size-4 shrink-0" />
                {access.paid
                  ? `${app.name} is a paid app. Create a free account first so we can unlock it for you after payment.`
                  : `Create a free account to get ${app.name}. It only takes a few seconds.`}
              </p>
              <AuthForm onDone={load} />
            </>
          )}

          {(access.state === "locked" || access.state === "pending") && (
            <div className="flex flex-col gap-3">
              {access.state === "pending" ? (
                <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm">
                  <p className="flex items-center gap-2 font-semibold"><Clock className="size-4" /> Waiting for approval</p>
                  <p className="mt-1 text-muted">We got your payment note. As soon as it&apos;s confirmed, this app unlocks on your account. Send your payment screenshot on WhatsApp to speed it up.</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button onClick={() => sendScreenshot(access)} className="flex items-center gap-1.5 rounded-xl bg-[#25D366] px-4 py-2 text-sm font-semibold text-white"><MessageCircle className="size-4" /> Send screenshot</button>
                    <button onClick={load} className="rounded-xl bg-ink px-4 py-2 text-sm font-semibold text-bg">Check again</button>
                  </div>
                </div>
              ) : (
                <>
                  {access.discountUrl && (
                    <a href={access.discountUrl} target="_blank" rel="noopener" className="flex items-center justify-between gap-2 rounded-2xl bg-brand px-5 py-3.5 font-semibold text-white shadow-lg shadow-brand/25">
                      <span className="flex items-center gap-2"><Gift className="size-5" /> {access.discountLabel || "Pay with your invite discount"}</span>
                      <ExternalLink className="size-4" />
                    </a>
                  )}
                  {access.payUrl ? (
                    <a href={access.payUrl} target="_blank" rel="noopener" className={access.discountUrl ? "flex items-center justify-between rounded-2xl bg-surface-2 px-5 py-3.5 font-semibold" : "flex items-center justify-between gap-2 rounded-2xl bg-brand px-5 py-3.5 font-semibold text-white shadow-lg shadow-brand/25"}>
                      <span>Pay {formatPrice(access.priceLabel) || "now"}{access.discountUrl && " (full price)"}</span>
                      <ExternalLink className="size-4" />
                    </a>
                  ) : (
                    <p className="text-sm text-muted">Payment link coming soon. Contact the developer to get access.</p>
                  )}
                  {access.payUrl && (
                    <div className="rounded-2xl bg-[#25D366]/10 p-4">
                      <p className="text-sm font-medium">After you pay, send a screenshot of your payment on WhatsApp so we can unlock the app for you.</p>
                      <button onClick={() => sendScreenshot(access)} disabled={busy} className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] px-5 py-3 text-sm font-semibold text-white disabled:opacity-60">
                        <MessageCircle className="size-5" /> Send screenshot on WhatsApp
                      </button>
                      <button onClick={() => post("claim")} disabled={busy} className="mt-2 w-full text-center text-sm font-medium text-muted">
                        I&apos;ve paid, notify the studio
                      </button>
                    </div>
                  )}
                  {!!access.creditPrice && (
                    <button onClick={() => post("redeem")} disabled={busy || access.credits < access.creditPrice} className="rounded-2xl bg-surface-2 px-5 py-3 text-sm font-semibold disabled:opacity-50">
                      Unlock with {access.creditPrice} credits <span className="font-normal text-muted">(you have {access.credits})</span>
                    </button>
                  )}
                </>
              )}
              <a href="/account" className="text-center text-sm font-medium text-brand">Invite friends and earn credits</a>
            </div>
          )}
          {error && <p className="mt-3 text-sm text-red-500">{error}</p>}
        </div>
      </div>
    </Sheet>
  );
}
