import { getDifficultyLevel } from "@/features/bill-difficulty/server/loaders/get-difficulty-level";
import type { DifficultyLevelEnum } from "@/features/bill-difficulty/shared/types";
import { getSiteSettings } from "@/features/site-settings/server/loaders/get-site-settings";
import { getOrigin } from "@/lib/utils/url";
import type { BillWithContent } from "../../shared/types";
import {
  createBillShareUrl,
  createShareMessage,
} from "../../shared/utils/bill-share-message";

// 純粋関数は shared/utils に切り出した（テストで server-only を読み込まないため）
export { createBillShareUrl, createShareMessage };

/**
 * シェアに必要なコンテキスト情報を取得
 */
export async function getShareContext(): Promise<{
  origin: string;
  difficulty: DifficultyLevelEnum;
}> {
  const [origin, difficulty] = await Promise.all([
    getOrigin(),
    getDifficultyLevel(),
  ]);

  return { origin, difficulty };
}

/**
 * 議案のシェアに必要なすべてのデータを取得
 */
export async function getBillShareData(bill: BillWithContent) {
  const [{ origin, difficulty }, { share_hashtag: shareHashtag }] =
    await Promise.all([getShareContext(), getSiteSettings()]);

  return {
    // 表示中の説明の版をシェアする（版は URL で決まり、設定と違うことがある）
    shareUrl: createBillShareUrl(
      origin,
      bill.id,
      bill.bill_content?.difficulty_level ?? difficulty
    ),
    shareMessage: createShareMessage(bill, shareHashtag),
    // シェア用OGP画像を優先的に使用、なければ通常のサムネイル
    thumbnailUrl: bill.share_thumbnail_url || bill.thumbnail_url,
  };
}
