import { createClient } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../types/supabase.types";
import { createPgClient } from "./pg/client";
import { getPgPool } from "./pg/pool";

/**
 * サーバー側（RLS を通さない）用のクライアント。
 * - DATABASE_URL が設定されていれば Neon（PostgreSQL）へ直接つなぐ
 * - なければ従来どおり Supabase（SUPABASE_URL / SUPABASE_SECRET_KEY）を使う
 * どちらでも `from().select()...` / `rpc()` の書き方は同じ。
 */
export function createAdminClient(): SupabaseClient<Database> {
  if (process.env.DATABASE_URL) {
    // 型は supabase-js のものを使い、実体は PostgreSQL 直結のクライアントにする
    return createPgClient(getPgPool()) as unknown as SupabaseClient<Database>;
  }
  return createClient<Database>(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SECRET_KEY!
  );
}
