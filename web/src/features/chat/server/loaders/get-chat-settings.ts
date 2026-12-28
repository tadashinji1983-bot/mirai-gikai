import "server-only";
import {
  isAiEnabled,
  parseSearchDomains,
} from "@mirai-gikai/shared/site-settings/ai-settings";
import { getSiteSettings } from "@/features/site-settings/server/loaders/get-site-settings";

export type ChatSettings = {
  /** AI質問機能が、管理画面のスイッチでオンになっているか */
  enabled: boolean;
  /** AIがWeb検索してよいサイト。空なら、検索しない */
  searchDomains: string[];
};

/** 管理画面「サイト設定」の、AI質問機能の設定を読む */
export async function getChatSettings(): Promise<ChatSettings> {
  const settings = await getSiteSettings();
  return {
    enabled: isAiEnabled(settings.ai_enabled),
    searchDomains: parseSearchDomains(settings.ai_search_domains).domains,
  };
}
