// ブラウザ向けの入口。pg など Node 専用の部品を含めない。
export type { Database } from "../types/supabase.types";
export { createClient as createBrowserClient } from "./browser";

export function createAdminClient(): never {
  throw new Error("createAdminClient はサーバー側でのみ使えます");
}
