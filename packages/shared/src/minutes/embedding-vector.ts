/** 検索用の数値（埋め込み）の長さ。短くして、保存と検索を軽くする */
export const EMBEDDING_DIMENSIONS = 256;

/**
 * 数値の並びを先頭の dimensions 個にし、長さ1に整える。
 * 長さ1のもの同士は、内積がそのまま「近さ」になる。
 */
export function toUnitVector(
  values: readonly number[],
  dimensions = EMBEDDING_DIMENSIONS
): number[] {
  if (values.length < dimensions) {
    throw new Error(
      `埋め込みの長さが足りません（${values.length} < ${dimensions}）`
    );
  }
  const cut = values.slice(0, dimensions);
  const norm = Math.sqrt(cut.reduce((sum, v) => sum + v * v, 0));
  if (norm === 0) throw new Error("埋め込みがすべて0です");
  return cut.map((v) => v / norm);
}
