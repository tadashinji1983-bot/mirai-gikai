import type { BillListItem, BillSortConfig } from "../../shared/types";
import { markEditedBills } from "../../shared/utils/mark-edited-bills";
import {
  findBillsWithDietSessions,
  findEditedBillIds,
} from "../repositories/bill-repository";

export async function getBills(
  sortConfig?: BillSortConfig,
  dietSessionId?: string | null
): Promise<BillListItem[]> {
  const bills =
    (await findBillsWithDietSessions(sortConfig, dietSessionId)) || [];
  const editedIds = await findEditedBillIds(bills.map((b) => b.id));
  return markEditedBills(bills, editedIds);
}
