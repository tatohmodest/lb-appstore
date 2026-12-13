import { Suspense } from "react";
import { CustomerManager } from "./customer-manager";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { getReferralBonus } from "@/lib/referrals";

export const metadata = { title: "Customers" };

export default function CustomersPage() {
  return (
    <Suspense fallback={<div className="skeleton h-96 rounded-3xl" />}>
      <Content />
    </Suspense>
  );
}

async function Content() {
  await requireAdmin();
  const [users, apps, bonus] = await Promise.all([
    db.user.findMany({
      orderBy: { createdAt: "desc" },
      take: 300,
      include: {
        access: { select: { appId: true, status: true, app: { select: { name: true } } } },
        referredBy: { select: { name: true } },
        _count: { select: { referrals: true } },
      },
    }),
    db.app.findMany({ where: { paid: true }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
    getReferralBonus(),
  ]);

  const data = users.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    credits: u.credits,
    disabled: u.disabled,
    code: u.referralCode,
    referredBy: u.referredBy?.name ?? null,
    referrals: u._count.referrals,
    joined: u.createdAt.toISOString(),
    access: u.access.map((a) => ({ appId: a.appId, appName: a.app.name, status: a.status })),
  }));

  return <CustomerManager users={data} apps={apps} bonus={bonus} />;
}
