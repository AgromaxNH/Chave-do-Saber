import { destroySession } from "@/lib/auth/session";

export async function POST() {
  await destroySession();

  return Response.json({
    success: true,
  });
}