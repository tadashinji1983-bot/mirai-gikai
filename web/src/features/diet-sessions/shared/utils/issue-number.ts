/**
 * 会期の「出典の名前」（例: なかやま議会だより No.39）から号数を取り出す。
 * 号数が読み取れなければ null。
 */
export function parseIssueNumber(
  label: string | null | undefined
): number | null {
  if (!label) return null;
  // 全角数字・全角ピリオドも受け付ける（管理画面で全角入力されても読めるように）
  const normalized = label
    .replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/．/g, ".");
  const match =
    normalized.match(/No\.?\s*(\d{1,4})/i) ??
    normalized.match(/第\s*(\d{1,4})\s*号/);
  if (!match) return null;
  const n = Number.parseInt(match[1], 10);
  return n > 0 ? n : null;
}

/** OGP画像生成用に、クエリの号数を検証する（1〜9999の整数のみ） */
export function parseIssueNumberParam(value: string | null): number | null {
  if (!value || !/^\d{1,4}$/.test(value)) return null;
  const n = Number.parseInt(value, 10);
  return n > 0 ? n : null;
}

/** 号数入りSNS共有画像のパス。号数が無ければ null */
export function issueShareImagePath(issueNumber: number | null): string | null {
  return issueNumber ? `/api/og/issue?n=${issueNumber}` : null;
}
