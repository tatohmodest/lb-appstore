import { db } from "@/lib/db";
import { createUserSession, verifyPassword } from "@/lib/user-auth";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");
  const user = email ? await db.user.findUnique({ where: { email } }) : null;
  if (!user || user.disabled || !verifyPassword(password, user.passwordHash)) {
    await new Promise((r) => setTimeout(r, 600));
    return Response.json({ ok: false, error: "Wrong email or password" }, { status: 401 });
  }
  await createUserSession(user.id);
  return Response.json({ ok: true });
}
