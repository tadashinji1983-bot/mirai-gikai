import "server-only";

import { createAdminClient } from "@mirai-gikai/supabase";

export async function findAllSiteSettingRows(): Promise<
  { key: string; value: string }[]
> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("site_settings")
    .select("key, value");

  if (error) {
    throw new Error(`サイト設定の取得に失敗しました: ${error.message}`);
  }
  return data ?? [];
}

export async function upsertSiteSettingRows(
  rows: { key: string; value: string }[]
) {
  const supabase = createAdminClient();
  const now = new Date().toISOString();
  const { error } = await supabase.from("site_settings").upsert(
    rows.map((r) => ({ key: r.key, value: r.value, updated_at: now })),
    { onConflict: "key" }
  );

  if (error) {
    throw new Error(`サイト設定の保存に失敗しました: ${error.message}`);
  }
}
