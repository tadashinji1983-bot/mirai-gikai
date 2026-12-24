"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/features/auth/server/lib/auth-server";
import { routes } from "@/lib/routes";
import {
  invalidateWebCache,
  WEB_CACHE_TAGS,
} from "@/lib/utils/cache-invalidation";
import { updateBillIsReviewCompleted } from "../repositories/bill-repository";

/** 議案一覧から、「内容を確認しました」のオン・オフを切り替える */
export async function updateIsReviewCompletedAction(
  billId: string,
  isReviewCompleted: boolean
) {
  await requireAdmin();

  if (!billId) {
    throw new Error("必要なパラメータが不足しています");
  }

  try {
    await updateBillIsReviewCompleted(billId, isReviewCompleted);
    // 公開サイトの「確認中」表示を更新するため、web側のキャッシュを無効化
    await invalidateWebCache([WEB_CACHE_TAGS.BILLS]);
  } catch (error) {
    console.error("Error updating is_review_completed:", error);
    throw new Error("確認済みの更新に失敗しました");
  }

  revalidatePath(routes.bills());
}
