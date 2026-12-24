/** 議案の一覧に、「文章を書き換えたことがあるか」を足す */
export function markEditedBills<T extends { id: string }>(
  bills: readonly T[],
  editedBillIds: readonly string[]
): (T & { hasEditedContent: boolean })[] {
  const edited = new Set(editedBillIds);
  return bills.map((bill) => ({
    ...bill,
    hasEditedContent: edited.has(bill.id),
  }));
}
