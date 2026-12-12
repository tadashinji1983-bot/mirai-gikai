import type { Database } from "@mirai-gikai/supabase";
import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";
import {
  createVisitorToken,
  readVisitorId,
  usesVisitorCookie,
  VISITOR_COOKIE,
  VISITOR_COOKIE_OPTIONS,
} from "../anonymous-user/session";

/**
 * 訪問者のセッションを整える。
 * - Neon 直結: 訪問者IDのCookieが無ければ発行する
 * - Supabase: アクセストークンの有効期限を確認し、期限切れならリフレッシュして cookie に書き戻す
 */
export async function updateSupabaseSession(request: NextRequest) {
  if (usesVisitorCookie) {
    return ensureVisitorCookie(request);
  }

  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabasePublishableKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !supabasePublishableKey) {
    return supabaseResponse;
  }

  const supabase = createServerClient<Database>(
    supabaseUrl,
    supabasePublishableKey,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }
          supabaseResponse = NextResponse.next({
            request,
          });
          for (const { name, value, options } of cookiesToSet) {
            supabaseResponse.cookies.set(name, value, options);
          }
        },
      },
    }
  );

  // トークンリフレッシュをトリガーする
  // getUser() はサーバーに問い合わせてトークンの有効性を確認し、
  // 期限切れの場合は自動的にリフレッシュする
  await supabase.auth.getUser();

  return supabaseResponse;
}

async function ensureVisitorCookie(request: NextRequest) {
  const current = await readVisitorId(
    request.cookies.get(VISITOR_COOKIE)?.value
  );
  if (current) return NextResponse.next({ request });

  const token = await createVisitorToken(crypto.randomUUID());
  // 同じリクエストの後続処理（Server Component など）からも読めるようにする
  request.cookies.set(VISITOR_COOKIE, token);
  const response = NextResponse.next({ request });
  response.cookies.set(VISITOR_COOKIE, token, VISITOR_COOKIE_OPTIONS);
  return response;
}
