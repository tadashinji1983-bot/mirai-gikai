import "server-only";

import type { Database } from "@mirai-gikai/supabase";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import {
  readVisitorId,
  usesVisitorCookie,
  VISITOR_COOKIE,
} from "@/lib/anonymous-user/session";
import { env } from "@/lib/env";

export async function createChatSupabaseServerClient() {
  const cookieStore = await cookies();

  return createServerClient<Database>(
    env.supabaseUrl,
    env.supabasePublishableKey,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll() {
          // Route Handlers cannot mutate cookies; ignore writes.
        },
      },
    }
  );
}

/**
 * 訪問者（匿名ユーザー）を返す。
 * Supabase の auth.getUser() と同じ形（{ data: { user }, error }）で返す。
 */
export async function getChatSupabaseUser() {
  if (usesVisitorCookie) {
    const cookieStore = await cookies();
    const id = await readVisitorId(cookieStore.get(VISITOR_COOKIE)?.value);
    if (!id) {
      return {
        data: { user: null },
        error: { message: "Anonymous session required" },
      } as unknown as Awaited<ReturnType<typeof getSupabaseUser>>;
    }
    return {
      data: { user: { id, is_anonymous: true } },
      error: null,
    } as unknown as Awaited<ReturnType<typeof getSupabaseUser>>;
  }
  return getSupabaseUser();
}

async function getSupabaseUser() {
  const supabase = await createChatSupabaseServerClient();
  return supabase.auth.getUser();
}
