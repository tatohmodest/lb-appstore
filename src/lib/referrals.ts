import "server-only";
import { randomBytes } from "node:crypto";
import { db } from "./db";

export const DEFAULT_BONUS = 100;

export async function getReferralBonus() {
  const row = await db.setting.findUnique({ where: { key: "referralBonus" } });
  const n = Number(row?.value);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : DEFAULT_BONUS;
}

export async function setReferralBonus(n: number) {
  await db.setting.upsert({ where: { key: "referralBonus" }, update: { value: String(n) }, create: { key: "referralBonus", value: String(n) } });
}

export async function newReferralCode() {
  for (let i = 0; i < 5; i++) {
    const code = randomBytes(5).toString("base64url").replace(/[-_]/g, "x").slice(0, 7).toUpperCase();
    if (!(await db.user.findUnique({ where: { referralCode: code }, select: { id: true } }))) return code;
  }
  return randomBytes(8).toString("hex").toUpperCase();
}

/**
 * Gives a user access to an app. The first time a referred user is granted a
 * paid app, whoever referred them earns the referral bonus (once per user).
 */
export async function grantAccess(userId: string, appId: string, source: "admin" | "credits" | "free", note = "") {
  await db.appAccess.upsert({
    where: { userId_appId: { userId, appId } },
    update: { status: "granted", grantedAt: new Date(), source, ...(note && { note }) },
    create: { userId, appId, status: "granted", grantedAt: new Date(), source, note },
  });

  if (source === "credits") return; // bonus is only earned by real purchases
  const user = await db.user.findUnique({ where: { id: userId }, select: { referredById: true } });
  if (!user?.referredById) return;
  const already = await db.creditEntry.findFirst({
    where: { userId: user.referredById, reason: "referral", note: { contains: `[${userId}]` } },
    select: { id: true },
  });
  if (already) return;
  const bonus = await getReferralBonus();
  if (bonus <= 0) return;
  await db.$transaction([
    db.creditEntry.create({ data: { userId: user.referredById, amount: bonus, reason: "referral", note: `Referral purchase [${userId}]` } }),
    db.user.update({ where: { id: user.referredById }, data: { credits: { increment: bonus } } }),
  ]);
}
