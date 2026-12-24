const MAX_WIDTH = 1600;
const KEEP_ORIGINAL_BYTES = 1024 * 1024;
const QUALITY = 0.85;

/**
 * アップロード前に画像を縮小して、データベースの容量を節約する。
 * 幅1600px以下で1MB以下の画像と、GIF（動きが消えるため）はそのまま返す。
 * 縮小できなかったときも元のファイルを返す（アップロードを止めない）。
 */
export async function resizeImageForUpload(file: File): Promise<File> {
  if (file.type === "image/gif") return file;

  try {
    const bitmap = await createImageBitmap(file);
    const needsResize = bitmap.width > MAX_WIDTH;
    if (!needsResize && file.size <= KEEP_ORIGINAL_BYTES) {
      bitmap.close();
      return file;
    }

    const scale = needsResize ? MAX_WIDTH / bitmap.width : 1;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      bitmap.close();
      return file;
    }
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", QUALITY)
    );
    if (!blob || blob.type !== "image/webp" || blob.size >= file.size) {
      return file;
    }
    const baseName = file.name.replace(/\.[^.]+$/, "") || "image";
    return new File([blob], `${baseName}.webp`, { type: "image/webp" });
  } catch (error) {
    console.error("Resize image error:", error);
    return file;
  }
}
