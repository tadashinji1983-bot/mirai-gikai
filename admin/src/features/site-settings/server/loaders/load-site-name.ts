import "server-only";

import { DEFAULT_SITE_SETTINGS } from "@mirai-gikai/shared/site-settings/definitions";
import { loadSiteSettings } from "./load-site-settings";

/**
 * 管理画面のタイトルや画像に入れるサイト名（「サイト設定」で保存した値）。
 * 読み込みに失敗しても、管理画面を止めないように既定値で返す。
 */
export async function loadSiteName(): Promise<string> {
  try {
    return (await loadSiteSettings()).site_name;
  } catch (error) {
    console.error("Failed to load site name:", error);
    return DEFAULT_SITE_SETTINGS.site_name;
  }
}
