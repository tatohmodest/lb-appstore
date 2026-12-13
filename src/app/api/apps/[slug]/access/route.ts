import { REQUIRE_ACCOUNT } from "@/lib/config";
import { db } from "@/lib/db";
import { getUser } from "@/lib/user-auth";

/**
 * What the current visitor may do with an app. This is the only place a paid
 * app's real url and checkout links leave the server, and only for signed-in
 * customers.
 */
export async function GET(_: Request, ctx: RouteContext<"/api/apps/[slug]/access">) {
  const { slug } = await ctx.params;
  const app = await db.app.findFirst({ where: { slug, published: true } });
  if (!app) return Response.json({ state: "missing" }, { status: 404 });
  const user = await getUser();
  if (!app.paid) {
    if (REQUIRE_ACCOUNT && !user) return Response.json({ state: "signed-out", paid: false });
    return Response.json({ state: "granted", url: app.url });
  }
  if (!user) return Response.json({ state: "signed-out", paid: true, priceLabel: app.priceLabel });

  const access = await db.appAccess.findUnique({ where: { userId_appId: { userId: user.id, appId: app.id } } });
  if (access?.status === "granted") return Response.json({ state: "granted", url: app.url });

  const referred = !!user.referredById;
  return Response.json({
    state: access?.status === "pending" ? "pending" : "locked",
    priceLabel: app.priceLabel,
    payUrl: app.paymentLink,
    discountUrl: referred ? app.discountLink : null,
    discountLabel: referred ? app.discountLabel : null,
    creditPrice: app.creditPrice,
    credits: user.credits,
    email: user.email,
  });
}
