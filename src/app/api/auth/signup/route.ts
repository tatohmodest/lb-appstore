import { z } from "zod";
import { db } from "@/lib/db";
import { newReferralCode } from "@/lib/referrals";
import { createUserSession, hashPassword } from "@/lib/user-auth";

const schema = z.object({
  name: z.string().trim().min(1, "Enter your name").max(60),
  email: z.email("Enter a valid email").transform((v) => v.toLowerCase()),
  password: z.string().min(8, "Password must be at least 8 characters").max(200),
  ref: z.string().trim().max(20).optional(),
});

export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return Response.json({ ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" }, { status: 400 });
  const { name, email, password, ref } = parsed.data;

  if (await db.user.findUnique({ where: { email }, select: { id: true } })) {
    return Response.json({ ok: false, error: "That email already has an account. Sign in instead." }, { status: 409 });
  }
  const referrer = ref ? await db.user.findUnique({ where: { referralCode: ref.toUpperCase() }, select: { id: true } }) : null;
  const user = await db.user.create({
    data: { name, email, passwordHash: hashPassword(password), referralCode: await newReferralCode(), referredById: referrer?.id ?? null },
  });
  await createUserSession(user.id);
  return Response.json({ ok: true });
}
