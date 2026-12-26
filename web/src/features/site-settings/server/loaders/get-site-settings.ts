import "server-only";
import {
  DEFAULT_SITE_SETTINGS,
  resolveSiteSettings,
  type SiteSettings,
} from "@mirai-gikai/shared/site-settings/definitions";
import { unstable_cache } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { findAllSiteSettingRows } from "../repositories/site-settings-repository";

/**
 * 環境変数での指定（以前からの設定方法）を、既定値として残す。
 * 管理画面で保存した値があれば、そちらが優先される。
 */
function baseDefaults(): SiteSettings {
  return {
    ...DEFAULT_SITE_SETTINGS,
    operator_name:
      process.env.NEXT_PUBLIC_OPERATOR_NAME ||
      DEFAULT_SITE_SETTINGS.operator_name,
    operator_contact:
      process.env.NEXT_PUBLIC_OPERATOR_CONTACT ||
      DEFAULT_SITE_SETTINGS.operator_contact,
  };
}

/**
 * サイト設定を取得する。
 * 取得に失敗してもサイト全体は止めず、既定値で表示する
 * （失敗した結果はキャッシュに載せない）。
 */
export async function getSiteSettings(): Promise<SiteSettings> {
  try {
    // 保存済みのキャッシュに、後から増えた項目が無くても、既定値で補う
    return { ...baseDefaults(), ...(await _getCachedSiteSettings()) };
  } catch (error) {
    console.error("Failed to load site settings:", error);
    return baseDefaults();
  }
}

const _getCachedSiteSettings = unstable_cache(
  async (): Promise<SiteSettings> => {
    const rows = await findAllSiteSettingRows();
    return resolveSiteSettings(rows, baseDefaults());
  },
  ["site-settings"],
  {
    revalidate: 3600, // 1時間（管理画面で保存すると、すぐ更新される）
    tags: [CACHE_TAGS.SITE_SETTINGS],
  }
);
