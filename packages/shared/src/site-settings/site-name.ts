/**
 * サイト名まわりの、設定値から文字列を作る純粋関数。
 * 公開サイト（web）と管理画面（admin）の両方で使う。
 */

/** ページタイトルの末尾にサイト名をつける（例：「議案を検索する | サイト名」） */
export function withSiteName(title: string, siteName: string): string {
  return `${title} | ${siteName}`;
}

/** 先頭の「#」「＃」を取り除いた、ハッシュタグの本体。空白だけなら空文字 */
export function normalizeShareHashtag(raw: string): string {
  return raw.trim().replace(/^[#＃]+/, "").trim();
}

/**
 * ハッシュタグとして使える文字だけか。
 * 空は「ハッシュタグをつけない」の意味なので有効。空白・「#」・記号は不可
 * （文字・数字・「_」・「ー」・「々」などだけ許す）。
 */
export function isValidShareHashtag(raw: string): boolean {
  const tag = normalizeShareHashtag(raw);
  if (tag === "") return true;
  return /^[\p{L}\p{N}\p{M}_ー々]+$/u.test(tag);
}

/** 共有文の末尾につける「#タグ」。ハッシュタグが空なら空文字 */
export function toShareHashtagText(raw: string): string {
  const tag = normalizeShareHashtag(raw);
  return tag === "" ? "" : `#${tag}`;
}

/**
 * 画像に入れる1行の見出しが、幅に収まる文字サイズ（px）。
 * 名前が長いと、基準の大きさでは、はみ出すため小さくする。基準より大きくはしない。
 */
export function fitTitleFontSize(
  text: string,
  options: { maxFontSize: number; maxWidth: number; letterSpacing: number }
): number {
  const length = Math.max(1, [...text].length);
  const fit = Math.floor(options.maxWidth / length - options.letterSpacing);
  return Math.max(1, Math.min(options.maxFontSize, fit));
}
