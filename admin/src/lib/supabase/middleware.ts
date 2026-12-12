import type { Database } from "@mirai-gikai/supabase";
import { createServerClient } from "@supabase/ssr";
import type { User } from "@supabase/supabase-js";
import { type NextRequest, NextResponse } from "next/server";
import { isCredentialsAuth } from "../auth/auth-mode";
import {
  ADMIN_SESSION_COOKIE,
  readAdminSessionToken,
} from "../auth/credentials-session";
import { env } from "../env";

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  // Neon 直結時: 署名つきCookieを確認するだけ（DB には問い合わせない）。
  // ユーザーが今も存在するかは、Server Action などの getCurrentAdmin() で再確認する。
  if (isCredentialsAuth) {
    const session = await readAdminSessionToken(
      request.cookies.get(ADMIN_SESSION_COOKIE)?.value
    );
    const user = session
      ? ({
          id: session.id,
          app_metadata: { roles: session.roles },
        } as unknown as User)
      : null;
    return { supabaseResponse, user };
  }

  const supabase = createServerClient<Database>(
    env.supabaseUrl,
    env.supabasePublishableKey,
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

  // Do not run code between createServerClient and
  // supabase.auth.getUser(). A simple mistake could make it very hard to debug
  // issues with users being randomly logged out.

  // IMPORTANT: DO NOT REMOVE auth.getUser()
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return { supabaseResponse, user };
}
