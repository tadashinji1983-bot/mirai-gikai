import { NextResponse } from "next/server";
import { isCredentialsAuth } from "@/lib/auth/auth-mode";
import { ADMIN_SESSION_COOKIE } from "@/lib/auth/credentials-session";

export async function POST() {
  if (!isCredentialsAuth) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const response = NextResponse.json({ ok: true });
  response.cookies.delete(ADMIN_SESSION_COOKIE);
  return response;
}
