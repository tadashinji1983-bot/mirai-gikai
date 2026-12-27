import { toShareHashtagText } from "@mirai-gikai/shared/site-settings/site-name";
import type { DifficultyLevelEnum } from "@/features/bill-difficulty/shared/types";
import { billDetailPathFor } from "@/features/bill-difficulty/shared/utils/bill-detail-path";
import type { BillWithContent } from "../types";

/**
 * シェアURLを生成する。版（やさしい版・詳しい版）ごとのパーマリンクを使う
 */
export function createBillShareUrl(
  origin: string,
  billId: string,
  difficulty: DifficultyLevelEnum
): string {
  return `${origin}${billDetailPathFor(billId, difficulty)}`;
}

/**
 * シェアメッセージを生成
 * ハッシュタグは管理画面の設定（空ならつけない）
 */
export function createShareMessage(
  bill: BillWithContent,
  shareHashtag: string
): string {
  const displayTitle = bill.bill_content?.title ?? bill.name;
  const hashtag = toShareHashtagText(shareHashtag);
  return hashtag ? `${displayTitle} ${hashtag}` : displayTitle;
}
