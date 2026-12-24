/** 議案にサムネイルが未設定のときに表示する、既定の画像（1200×630） */
export const DEFAULT_BILL_THUMBNAIL_SRC = "/img/default-bill-thumbnail.png";

/** サムネイルが未設定（null・空文字）のときは、既定の画像を返す */
export function resolveThumbnailSrc(
  thumbnailUrl: string | null | undefined
): string {
  return thumbnailUrl ? thumbnailUrl : DEFAULT_BILL_THUMBNAIL_SRC;
}
