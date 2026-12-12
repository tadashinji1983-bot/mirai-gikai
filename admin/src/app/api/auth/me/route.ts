import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/features/auth/server/lib/auth-server";
import { isCredentialsAuth } from "@/lib/auth/auth-mode";

export async function GET() {
  if (!isCredentialsAuth) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const admin = await getCurrentAdmin();
  if (!admin) return NextResponse.json({ user: null });
  return NextResponse.json({ user: { id: admin.id, email: admin.email } });
}
