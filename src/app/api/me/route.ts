import { getUser } from "@/lib/user-auth";

export async function GET() {
  const user = await getUser();
  return Response.json({ user: user && { name: user.name, credits: user.credits } });
}
