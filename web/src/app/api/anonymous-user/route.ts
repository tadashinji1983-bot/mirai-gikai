import { type NextRequest, NextResponse } from "next/server";
import {
  createVisitorToken,
  readVisitorId,
  usesVisitorCookie,
  VISITOR_COOKIE,
  VISITOR_COOKIE_OPTIONS,
} from "@/lib/anonymous-user/session";

/**
 * 訪問者IDを返す（Neon 直結のときだけ有効）。
 * Cookie が無ければ（middleware を通っていない場合など）ここで発行する。
 */
export async function GET(request: NextRequest) {
  if (!usesVisitorCookie) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const existing = await readVisitorId(
    request.cookies.get(VISITOR_COOKIE)?.value
  );
  if (existing) {
    return NextResponse.json({ id: existing });
  }

  const id = crypto.randomUUID();
  const response = NextResponse.json({ id });
  response.cookies.set(
    VISITOR_COOKIE,
    await createVisitorToken(id),
    VISITOR_COOKIE_OPTIONS
  );
  return response;
}
