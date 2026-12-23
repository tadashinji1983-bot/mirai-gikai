export type MoveDirection = "up" | "down";

/**
 * 並んでいる ID の列で、指定した ID を1つ上／下に動かした新しい列を返す。
 * 先頭を上へ、末尾を下へ動かそうとした場合や、ID が無い場合は null を返す。
 */
export function moveItem(
  ids: readonly string[],
  id: string,
  direction: MoveDirection
): string[] | null {
  const index = ids.indexOf(id);
  if (index === -1) return null;
  const target = direction === "up" ? index - 1 : index + 1;
  if (target < 0 || target >= ids.length) return null;
  const next = [...ids];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

/** 並び順の番号を 10, 20, 30… と振り直す（あとから間に挟めるように10刻み）。 */
export function assignOrderNumbers(ids: readonly string[]): {
  id: string;
  order: number;
}[] {
  return ids.map((id, i) => ({ id, order: (i + 1) * 10 }));
}
