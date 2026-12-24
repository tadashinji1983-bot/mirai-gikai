"use server";

import {
  isSiteSettingKey,
  validateSiteSettingValue,
} from "@mirai-gikai/shared/site-settings/definitions";
import { requireAdmin } from "@/features/auth/server/lib/auth-server";
import {
  invalidateWebCache,
  WEB_CACHE_TAGS,
} from "@/lib/utils/cache-invalidation";
import { getErrorMessage } from "@/lib/utils/get-error-message";
import { upsertSiteSettingRows } from "../repositories/site-settings-repository";

/** サイト設定を保存する。入力は { 項目のキー: 値 } */
export async function saveSiteSettings(values: Record<string, string>) {
  try {
    await requireAdmin();

    const rows: { key: string; value: string }[] = [];
    for (const [key, raw] of Object.entries(values)) {
      if (!isSiteSettingKey(key)) {
        return { error: "不明な項目が含まれています" };
      }
      const problem = validateSiteSettingValue(key, raw);
      if (problem) {
        return { error: problem };
      }
      rows.push({ key, value: raw.trim() });
    }

    await upsertSiteSettingRows(rows);
    await invalidateWebCache([WEB_CACHE_TAGS.SITE_SETTINGS]);
    return { ok: true as const };
  } catch (error) {
    console.error("Save site settings error:", error);
    return {
      error: getErrorMessage(error, "サイト設定の保存中にエラーが発生しました"),
    };
  }
}
