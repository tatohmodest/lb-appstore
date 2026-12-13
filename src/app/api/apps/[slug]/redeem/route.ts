import { db } from "@/lib/db";
import { grantAccess } from "@/lib/referrals";
import { getUser } from "@/lib/user-auth";

/** Spend referral credits to unlock an app that has a credit price. */
export async function POST(_: Request, ctx: RouteContext<"/api/apps/[slug]/redeem">) {
  const { slug } = await ctx.params;
  const user = await getUser();
  if (!user) return Response.json({ ok: false, error: "Sign in first" }, { status: 401 });
  const app = await db.app.findFirst({ where: { slug, published: true, paid: true }, select: { id: true, name: true, creditPrice: true } });
  if (!app?.creditPrice) return Response.json({ ok: false, error: "This app can't be unlocked with credits" }, { status: 400 });

  // Atomic: only deducts while the balance still covers the price.
  const { count } = await db.user.updateMany({
    where: { id: user.id, credits: { gte: app.creditPrice } },
    data: { credits: { decrement: app.creditPrice } },
  });
  if (!count) return Response.json({ ok: false, error: `You need ${app.creditPrice} credits` }, { status: 400 });
  await db.creditEntry.create({ data: { userId: user.id, amount: -app.creditPrice, reason: "redeem", note: app.name } });
  await grantAccess(user.id, app.id, "credits");
  return Response.json({ ok: true });
}
