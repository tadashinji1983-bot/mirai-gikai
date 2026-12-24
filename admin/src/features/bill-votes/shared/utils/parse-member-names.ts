/**
 * 議員名簿の入力（1行に1人）を、名前の配列にする。
 * 前後の空白を除き、空行と重複は取り除く（順番は入力のまま）。
 */
export function parseMemberNames(text: string): string[] {
  const seen = new Set<string>();
  const names: string[] = [];
  for (const line of text.split(/\r?\n/)) {
    const name = line.trim();
    if (name === "" || seen.has(name)) continue;
    seen.add(name);
    names.push(name);
  }
  return names;
}
