const NOT_READY = "（準備中）";

/** 運営者情報の表示用の文字列。未設定・空白だけのときは「（準備中）」 */
export function operatorLabel(value: string | undefined | null): string {
  const trimmed = value?.trim();
  return trimmed ? trimmed : NOT_READY;
}
