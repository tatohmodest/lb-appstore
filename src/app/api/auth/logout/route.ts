import { destroyUserSession } from "@/lib/user-auth";

export async function POST() {
  await destroyUserSession();
  return Response.json({ ok: true });
}
