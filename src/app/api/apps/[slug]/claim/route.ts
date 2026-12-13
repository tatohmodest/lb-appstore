import { db } from "@/lib/db";
import { getUser } from "@/lib/user-auth";

/** "I've paid": puts a pending request in front of the admin. */
export async function POST(_: Request, ctx: RouteContext<"/api/apps/[slug]/claim">) {
  const { slug } = await ctx.params;
  const user = await getUser();
  if (!user) return Response.json({ ok: false, error: "Sign in first" }, { status: 401 });
  const app = await db.app.findFirst({ where: { slug, published: true, paid: true }, select: { id: true } });
  if (!app) return Response.json({ ok: false }, { status: 404 });
  await db.appAccess.upsert({
    where: { userId_appId: { userId: user.id, appId: app.id } },
    update: {},
    create: { userId: user.id, appId: app.id, status: "pending", source: "admin" },
  });
  return Response.json({ ok: true });
}
