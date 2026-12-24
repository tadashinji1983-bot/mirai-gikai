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
    throw new Error(`Failed to fetch site settings: ${error.message}`);
  }
  return data ?? [];
}
