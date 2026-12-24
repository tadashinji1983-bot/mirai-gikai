import "server-only";
import type { Metadata } from "next";
import type { DifficultyLevelEnum } from "@/features/bill-difficulty/shared/types";
import { buildBillDetailMetadata } from "../../shared/utils/bill-seo";
import { getBillById } from "./get-bill-by-id";
import { getBillShareImageUrl } from "./get-bill-share-image-url";

/**
 * 議案詳細ページ（やさしい版・詳しい版）の Metadata。
 * 版は URL で決まり、利用者の設定（Cookie）には左右されない。
 */
export async function generateBillDetailMetadata(
  billId: string,
  level: DifficultyLevelEnum
): Promise<Metadata> {
  const bill = await getBillById(billId, level);

  if (!bill) {
    return {
      title: "議案が見つかりません",
    };
  }

  return buildBillDetailMetadata(bill, level, await getBillShareImageUrl(bill));
}
