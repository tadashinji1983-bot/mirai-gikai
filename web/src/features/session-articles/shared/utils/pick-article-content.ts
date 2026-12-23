import type { DifficultyLevelEnum } from "@/features/bill-difficulty/shared/types";

/**
 * 表示する本文を選ぶ。
 * かんたん表示（normal）で「簡単な説明」があればそれを、なければ詳しい説明（本文）を返す。
 */
export function pickArticleContent(
  article: { content: string; simple_content: string | null },
  level: DifficultyLevelEnum
): string {
  const simple = article.simple_content?.trim();
  if (level === "normal" && simple) return simple;
  return article.content;
}
