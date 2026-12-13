import { db } from "@/lib/db";
import { getUser } from "@/lib/user-auth";

/** Slugs of the apps the signed-in customer has been granted. */
export async function GET() {
  const user = await getUser();
  if (!user) return Response.json({ slugs: [] });
  const rows = await db.appAccess.findMany({ where: { userId: user.id, status: "granted" }, select: { app: { select: { slug: true } } } });
  return Response.json({ slugs: rows.map((r) => r.app.slug) });
}
