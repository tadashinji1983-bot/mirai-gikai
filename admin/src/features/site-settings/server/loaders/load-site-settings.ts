import "server-only";

import {
  resolveSiteSettings,
  type SiteSettings,
} from "@mirai-gikai/shared/site-settings/definitions";
import { findAllSiteSettingRows } from "../repositories/site-settings-repository";

/** 管理画面で編集する現在の値（保存済みの値、なければ既定値） */
export async function loadSiteSettings(): Promise<SiteSettings> {
  return resolveSiteSettings(await findAllSiteSettingRows());
}
