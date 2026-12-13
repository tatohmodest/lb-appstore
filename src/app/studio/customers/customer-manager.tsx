"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { Check, Gift, Search, X } from "lucide-react";
import { adjustCredits, grantUserAccess, revokeUserAccess, saveReferralBonus, setUserDisabled } from "../actions";
import { cn } from "@/lib/utils";

type User = {
  id: string;
  name: string;
  email: string;
  credits: number;
  disabled: boolean;
  code: string;
  referredBy: string | null;
  referrals: number;
  joined: string;
  access: { appId: string; appName: string; status: string }[];
};
type PaidApp = { id: string; name: string };

export function CustomerManager({ users, apps, bonus }: { users: User[]; apps: PaidApp[]; bonus: number }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [pending, start] = useTransition();
  const [bonusInput, setBonusInput] = useState(String(bonus));

  const run = (fn: () => Promise<unknown>) => start(async () => (await fn(), router.refresh()));

  const requests = useMemo(() => users.flatMap((u) => u.access.filter((a) => a.status === "pending").map((a) => ({ user: u, ...a }))), [users]);
  const shown = users.filter((u) => `${u.name} ${u.email} ${u.code}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className={cn("flex flex-col gap-6", pending && "opacity-70")}>
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Customers</h1>
        <p className="text-sm text-muted">{users.length} accounts. Grant access to paid apps once their payment lands.</p>
      </div>

      <section className="rounded-3xl bg-surface p-6 elevated">
        <h2 className="flex items-center gap-2 font-semibold"><Gift className="size-4" /> Referral bonus</h2>
        <p className="mt-1 text-sm text-muted">Credits a person earns the first time someone they invited gets a paid app. Set 0 to turn it off.</p>
        <div className="mt-3 flex gap-2">
          <input type="number" min={0} value={bonusInput} onChange={(e) => setBonusInput(e.target.value)} className="w-32 rounded-xl bg-surface-2 px-3.5 py-2.5 outline-none focus:ring-2 focus:ring-brand/40" />
          <button onClick={() => run(() => saveReferralBonus(Number(bonusInput)))} className="rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-bg">Save</button>
        </div>
      </section>

      {requests.length > 0 && (
        <section className="rounded-3xl border border-amber-500/30 bg-amber-500/10 p-6">
          <h2 className="font-semibold">Waiting for approval ({requests.length})</h2>
          <p className="text-sm text-muted">These people said they paid. Check your payment dashboard, then approve.</p>
          <ul className="mt-3 divide-y divide-line/60">
            {requests.map((r) => (
              <li key={r.user.id + r.appId} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0 text-sm">
                  <p className="truncate font-medium">{r.user.name} <span className="font-normal text-muted">· {r.user.email}</span></p>
                  <p className="text-muted">wants {r.appName}</p>
                </div>
                <div className="flex shrink-0 gap-1.5">
                  <button onClick={() => run(() => grantUserAccess(r.user.id, r.appId))} className="flex items-center gap-1 rounded-full bg-brand px-3.5 py-1.5 text-sm font-semibold text-white"><Check className="size-4" /> Approve</button>
                  <button onClick={() => run(() => revokeUserAccess(r.user.id, r.appId))} aria-label="Reject" className="grid size-8 place-items-center rounded-full bg-surface"><X className="size-4" /></button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="relative">
        <Search className="absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email or referral code" className="w-full rounded-2xl bg-surface py-3 pr-4 pl-11 outline-none elevated focus:ring-2 focus:ring-brand/40" />
      </div>

      <ul className="flex flex-col gap-3">
        {shown.map((u) => (
          <UserCard key={u.id} u={u} apps={apps} run={run} />
        ))}
        {!shown.length && <li className="rounded-3xl bg-surface p-8 text-center text-sm text-muted elevated">No customers yet. They appear here when someone creates an account.</li>}
      </ul>
    </div>
  );
}

function UserCard({ u, apps, run }: { u: User; apps: PaidApp[]; run: (fn: () => Promise<unknown>) => void }) {
  const [appId, setAppId] = useState("");
  const [delta, setDelta] = useState("");
  const granted = new Set(u.access.filter((a) => a.status === "granted").map((a) => a.appId));
  const available = apps.filter((a) => !granted.has(a.id));

  return (
    <li className={cn("rounded-3xl bg-surface p-5 elevated", u.disabled && "opacity-60")}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate font-semibold">{u.name}</p>
          <p className="truncate text-sm text-muted">{u.email}</p>
          <p className="mt-1 text-xs text-muted">
            Code {u.code} · {u.referrals} invited{u.referredBy && ` · invited by ${u.referredBy}`} · joined {new Date(u.joined).toLocaleDateString()}
          </p>
        </div>
        <div className="text-right">
          <p className="text-xl font-bold tabular-nums">{u.credits}</p>
          <p className="text-xs text-muted">credits</p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {u.access.map((a) => (
          <span key={a.appId} className={cn("flex items-center gap-1 rounded-full py-1 pr-1 pl-3 text-xs font-medium", a.status === "granted" ? "bg-brand/15 text-brand" : "bg-amber-500/15 text-amber-600")}>
            {a.appName}{a.status === "pending" && " (pending)"}
            <button onClick={() => run(() => revokeUserAccess(u.id, a.appId))} aria-label={`Remove ${a.appName}`} className="grid size-5 place-items-center rounded-full hover:bg-black/10"><X className="size-3" /></button>
          </span>
        ))}
        {!u.access.length && <span className="text-xs text-muted">No paid apps</span>}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <select value={appId} onChange={(e) => setAppId(e.target.value)} className="rounded-xl bg-surface-2 px-3 py-2 text-sm outline-none">
          <option value="">Grant access to…</option>
          {available.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
        <button disabled={!appId} onClick={() => run(async () => (await grantUserAccess(u.id, appId), setAppId("")))} className="rounded-xl bg-ink px-3.5 py-2 text-sm font-semibold text-bg disabled:opacity-40">Grant</button>
        <input value={delta} onChange={(e) => setDelta(e.target.value)} placeholder="± credits" inputMode="numeric" className="w-24 rounded-xl bg-surface-2 px-3 py-2 text-sm outline-none" />
        <button disabled={!Number(delta)} onClick={() => run(async () => (await adjustCredits(u.id, Number(delta), "Admin adjustment"), setDelta("")))} className="rounded-xl bg-surface-2 px-3.5 py-2 text-sm font-semibold disabled:opacity-40">Apply</button>
        <button onClick={() => run(() => setUserDisabled(u.id, !u.disabled))} className="ml-auto text-sm font-medium text-red-500">{u.disabled ? "Enable" : "Disable"}</button>
      </div>
    </li>
  );
}
