"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/features/auth/server/lib/auth-server";
import { routes } from "@/lib/routes";
import {
  invalidateWebCache,
  WEB_CACHE_TAGS,
} from "@/lib/utils/cache-invalidation";
import {
  assignOrderNumbers,
  type MoveDirection,
  moveItem,
} from "@/lib/utils/move-item";
import {
  findBillById,
  findBillIdsInSessionOrder,
  updateBillDisplayOrder,
} from "../repositories/bill-repository";

/** 議案を、同じ会期の中で1つ上／下へ動かす（公開サイトの表示順が変わる） */
export async function moveBillAction(billId: string, direction: MoveDirection) {
  await requireAdmin();
  if (!billId) throw new Error("必要なパラメータが不足しています");

  try {
    const bill = await findBillById(billId);
    const ids = await findBillIdsInSessionOrder(bill.diet_session_id);
    const moved = moveItem(ids, billId, direction);
    if (!moved) return;

    // 番号を10刻みで振り直して保存する（同じ番号が並んでいても順序が確定する）
    for (const { id, order } of assignOrderNumbers(moved)) {
      await updateBillDisplayOrder(id, order);
    }
    await invalidateWebCache([WEB_CACHE_TAGS.BILLS]);
  } catch (error) {
    console.error("Error moving bill:", error);
    throw new Error("並び順の変更に失敗しました");
  }

  revalidatePath(routes.bills());
}
