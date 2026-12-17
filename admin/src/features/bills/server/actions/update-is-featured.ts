"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/features/auth/server/lib/auth-server";
import { routes } from "@/lib/routes";
import {
  invalidateWebCache,
  WEB_CACHE_TAGS,
} from "@/lib/utils/cache-invalidation";
import { updateBillIsFeatured } from "../repositories/bill-repository";

/** 議案一覧から、「注目の議案」のオン・オフを切り替える */
export async function updateIsFeaturedAction(
  billId: string,
  isFeatured: boolean
) {
  await requireAdmin();

  if (!billId) {
    throw new Error("必要なパラメータが不足しています");
  }

  try {
    await updateBillIsFeatured(billId, isFeatured);
    // web側のキャッシュを無効化
    await invalidateWebCache([WEB_CACHE_TAGS.BILLS]);
  } catch (error) {
    console.error("Error updating is_featured:", error);
    throw new Error("注目の更新に失敗しました");
  }

  revalidatePath(routes.bills());
}
