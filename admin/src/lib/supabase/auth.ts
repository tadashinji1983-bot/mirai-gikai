import "server-only";
import type { Database } from "@mirai-gikai/supabase";
import { findUserById } from "@mirai-gikai/supabase/credentials";
import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { isCredentialsAuth } from "../auth/auth-mode";
import {
  ADMIN_SESSION_COOKIE,
  readAdminSessionToken,
} from "../auth/credentials-session";
import { env } from "../env";

export type { User } from "@supabase/supabase-js";

/** 管理画面が使う認証操作（Supabase Auth と署名つきCookieの両方で同じ形） */
export type AuthClient = Pick<
  SupabaseClient<Database>["auth"],
  "getUser" | "signOut" | "exchangeCodeForSession"
>;

/** Neon 直結時: Cookie を確認し、DB にユーザーが今もいるかを見る */
async function createCredentialsAuthClient(): Promise<AuthClient> {
  const cookieStore = await cookies();
  return {
    async getUser() {
      const session = await readAdminSessionToken(
        cookieStore.get(ADMIN_SESSION_COOKIE)?.value
      );
      const row = session ? await findUserById(session.id) : null;
      if (!row) return { data: { user: null }, error: null };
      const user = {
        id: row.id,
        email: row.email,
        app_metadata: row.app_metadata,
        user_metadata: row.user_metadata,
        aud: "authenticated",
        created_at: row.created_at,
      } as unknown as User;
      return { data: { user }, error: null };
    },
    async signOut() {
      try {
        cookieStore.delete(ADMIN_SESSION_COOKIE);
      } catch {
        // Server Component では Cookie を書き換えられないので無視
      }
      return { error: null };
    },
    async exchangeCodeForSession() {
      throw new Error("この環境では Google ログインは使えません");
    },
  } as AuthClient;
}

/**
 * サーバーコンポーネント用の認証クライアントを作成
 * Server Components、Route Handlers、Server Actionsで使用
 */
export async function createAuthClient(): Promise<AuthClient> {
  if (isCredentialsAuth) {
    return createCredentialsAuthClient();
  }

  const cookieStore = await cookies();

  const serverClient = createServerClient<Database>(
    env.supabaseUrl,
    env.supabasePublishableKey,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, options);
            }
          } catch {
            // Server Componentでは無視
          }
        },
      },
    }
  );

  return serverClient.auth;
}
