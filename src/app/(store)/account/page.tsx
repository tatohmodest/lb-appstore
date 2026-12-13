import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { Clock, Gift, Users } from "lucide-react";
import { AuthPanel, CopyLink, LogoutButton } from "./account-client";
import { AppIcon } from "@/components/app-icon";
import { GetButton } from "@/components/get-button";
import { db } from "@/lib/db";
import { getReferralBonus } from "@/lib/referrals";
import { getUser } from "@/lib/user-auth";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Account", robots: { index: false } };

export default function AccountPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 pt-[calc(env(safe-area-inset-top)+1.5rem)] sm:px-8">
      <h1 className="text-3xl font-bold tracking-tight">Account</h1>
      <Suspense fallback={<div className="skeleton mt-6 h-72 rounded-3xl" />}>
        <AccountContent />
      </Suspense>
    </div>
  );
}

async function AccountContent() {
  const user = await getUser();
  if (!user) {
    return (
      <div className="mt-6 rounded-3xl bg-surface p-6 elevated">
        <p className="mb-4 text-sm text-muted">Sign in to open the apps you&apos;ve unlocked, invite friends and earn credits.</p>
        <AuthPanel />
      </div>
    );
  }

  const [access, log, referred, bonus] = await Promise.all([
    db.appAccess.findMany({ where: { userId: user.id }, include: { app: { select: { name: true, slug: true, subtitle: true, iconUrl: true, accentColor: true, url: true, version: true, priceLabel: true, category: { select: { name: true } } } } }, orderBy: { createdAt: "desc" } }),
    db.creditEntry.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 10 }),
    db.user.count({ where: { referredById: user.id } }),
    getReferralBonus(),
  ]);

  const granted = access.filter((a) => a.status === "granted");
  const pending = access.filter((a) => a.status === "pending");

  return (
    <div className="mt-6 flex flex-col gap-4">
      <section className="flex items-center justify-between gap-4 rounded-3xl bg-surface p-6 elevated">
        <div className="min-w-0">
          <p className="truncate text-lg font-semibold">{user.name}</p>
          <p className="truncate text-sm text-muted">{user.email}</p>
        </div>
        <LogoutButton />
      </section>

      <section className="rounded-3xl bg-surface p-6 elevated">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">My apps</h2>
            <p className="text-sm text-muted">{granted.length ? `${granted.length} unlocked on your account` : "Apps you unlock show up here."}</p>
          </div>
          <Link href="/apps" className="text-sm font-medium text-brand">Browse store</Link>
        </div>

        {granted.length > 0 ? (
          <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {granted.map(({ id, app }) => (
              <li key={id} className="flex items-center gap-3 rounded-2xl bg-surface-2 p-3">
                <Link href={`/apps/${app.slug}`} className="shrink-0">
                  <AppIcon name={app.name} iconUrl={app.iconUrl} accentColor={app.accentColor} size={56} />
                </Link>
                <div className="min-w-0 flex-1">
                  <Link href={`/apps/${app.slug}`} className="block truncate font-medium">{app.name}</Link>
                  <p className="truncate text-xs text-muted">{app.category?.name ?? app.subtitle} · v{app.version}</p>
                </div>
                <GetButton app={{ slug: app.slug, name: app.name, subtitle: app.subtitle, iconUrl: app.iconUrl, accentColor: app.accentColor, url: "", paid: true, priceLabel: null }} granted />
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-4 rounded-2xl bg-surface-2 p-6 text-center">
            <p className="text-sm text-muted">You haven&apos;t unlocked any apps yet. Open a paid app, pay, and send your screenshot to get access.</p>
            <Link href="/apps" className="mt-3 inline-block rounded-full bg-brand px-5 py-2 text-sm font-semibold text-white">Find an app</Link>
          </div>
        )}

        {pending.length > 0 && (
          <div className="mt-5">
            <h3 className="flex items-center gap-1.5 text-sm font-semibold"><Clock className="size-4 text-amber-500" /> Waiting for approval</h3>
            <ul className="mt-2 divide-y divide-line">
              {pending.map(({ id, app }) => (
                <li key={id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <Link href={`/apps/${app.slug}`} className="truncate font-medium">{app.name}</Link>
                  <span className="shrink-0 text-xs text-muted">Send your payment screenshot on WhatsApp</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section className="rounded-3xl bg-surface p-6 elevated">
        <h2 className="flex items-center gap-2 font-semibold"><Gift className="size-4 text-brand" /> Invite friends, earn credits</h2>
        <p className="mt-1 text-sm text-muted">
          Share your link. When someone you invite buys a paid app, you earn <b className="text-ink">{bonus} credits</b>, and they get the invite discount where an app offers one.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <CopyLink code={user.referralCode} />
          <span className="text-sm text-muted">Code <b className="tracking-widest text-ink">{user.referralCode}</b></span>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-surface-2 p-4"><p className="text-2xl font-bold tabular-nums">{user.credits}</p><p className="text-sm text-muted">Credits</p></div>
          <div className="rounded-2xl bg-surface-2 p-4"><p className="flex items-center gap-1.5 text-2xl font-bold tabular-nums"><Users className="size-5 text-muted" />{referred}</p><p className="text-sm text-muted">Friends joined</p></div>
        </div>
        {log.length > 0 && (
          <ul className="mt-4 divide-y divide-line text-sm">
            {log.map((e) => (
              <li key={e.id} className="flex justify-between py-2">
                <span className="text-muted">{e.reason === "referral" ? "Referral bonus" : e.reason === "redeem" ? `Unlocked ${e.note}` : e.note || "Adjustment"} · {formatDate(e.createdAt)}</span>
                <span className={e.amount >= 0 ? "font-semibold text-brand" : "font-semibold"}>{e.amount >= 0 ? "+" : ""}{e.amount}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

    </div>
  );
}
