/**
 * AI質問機能に関する設定の読み書き（純粋関数）。
 */

/** スイッチの値。管理画面では「on」「off」で保存する */
export const AI_SWITCH_ON = "on";
export const AI_SWITCH_OFF = "off";

export function isAiEnabled(value: string | null | undefined): boolean {
  return value === AI_SWITCH_ON;
}

const DOMAIN_PATTERN =
  /^(?=.{1,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/;

/** OpenAIのWeb検索で許せるドメインの上限 */
export const MAX_SEARCH_DOMAINS = 100;

/**
 * 「検索してよいサイト」の欄（1行に1つ）を、ドメインの一覧にする。
 * - https:// や パスが付いていたら、ドメインだけにする
 * - 空行と、#で始まる行（メモ）は無視する
 * - 形が正しくない行は errors に入れる
 */
export function parseSearchDomains(text: string): {
  domains: string[];
  errors: { line: number; value: string }[];
} {
  const domains: string[] = [];
  const errors: { line: number; value: string }[] = [];
  const lines = text.split(/\r?\n/);
  lines.forEach((raw, index) => {
    const trimmed = raw.trim();
    if (trimmed === "" || trimmed.startsWith("#")) return;
    const host = trimmed
      .replace(/^https?:\/\//i, "")
      .split(/[/?#]/)[0]
      .toLowerCase();
    if (!DOMAIN_PATTERN.test(host)) {
      errors.push({ line: index + 1, value: trimmed });
      return;
    }
    if (!domains.includes(host)) domains.push(host);
  });
  return { domains, errors };
}
