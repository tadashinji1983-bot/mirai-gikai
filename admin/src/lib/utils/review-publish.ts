/**
 * 「内容を確認しました」のチェックと、公開状態を結びつけるルール。
 *
 * - チェックを入れた → 公開する
 * - チェックを外した → 公開中なら下書きに戻す（「近日公開」などはそのまま）
 *
 * チェックが変わったときだけ使う。変わっていないときは、今の公開状態を保つ。
 */
export function publishStatusAfterReviewChange<T extends string>(
  current: T,
  isReviewCompleted: boolean
): T | "published" | "draft" {
  if (isReviewCompleted) return "published";
  return current === "published" ? "draft" : current;
}

/** 確認が済んでいないものは、公開できない */
export const REVIEW_REQUIRED_MESSAGE =
  "公開するには、先に「内容を確認しました」を入れてください";
