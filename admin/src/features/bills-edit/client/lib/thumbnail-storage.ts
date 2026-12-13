import { createBrowserClient } from "@mirai-gikai/supabase";
import { isCredentialsAuth } from "@/lib/auth/auth-mode";
import { BILL_THUMBNAILS_BUCKET } from "../../shared/constants";
import { getImageExtension } from "../../shared/utils/image-extension";

export interface UploadResult {
  url?: string;
  error?: string;
}

export interface DeleteResult {
  success: boolean;
  error?: string;
}

/** Neon 直結時: サーバー（/api/files）経由でアップロード */
async function uploadThumbnailViaServer(
  file: File,
  billId?: string,
  storagePrefix?: string
): Promise<UploadResult> {
  const form = new FormData();
  form.set("file", file);
  if (billId) form.set("billId", billId);
  if (storagePrefix) form.set("prefix", storagePrefix);
  try {
    const res = await fetch("/api/files", { method: "POST", body: form });
    const body = (await res.json().catch(() => null)) as {
      url?: string;
      error?: string;
    } | null;
    if (!res.ok || !body?.url) {
      return { error: body?.error ?? "アップロードに失敗しました" };
    }
    return { url: body.url };
  } catch (error) {
    console.error("Upload error:", error);
    return { error: "アップロードに失敗しました" };
  }
}

/**
 * サムネイル画像をSupabase Storageにアップロード
 * （Neon 直結時は /api/files 経由でデータベースに保存）
 */
export async function uploadThumbnail(
  file: File,
  billId?: string,
  storagePrefix?: string
): Promise<UploadResult> {
  if (isCredentialsAuth) {
    return uploadThumbnailViaServer(file, billId, storagePrefix);
  }
  const supabase = createBrowserClient();

  // ファイル形式チェック
  if (!file.type.startsWith("image/")) {
    return { error: "画像ファイルを選択してください" };
  }

  // ファイルサイズチェック (5MB以下)
  if (file.size > 5 * 1024 * 1024) {
    return { error: "ファイルサイズは5MB以下にしてください" };
  }

  try {
    // 新しいファイル名を生成
    const fileExt = getImageExtension(file.type, file.name);
    const prefix = storagePrefix ? `${storagePrefix}_` : "";
    const fileName = `${prefix}${billId || "new"}_${Date.now()}.${fileExt}`;

    // ファイルをアップロード
    const { data, error } = await supabase.storage
      .from(BILL_THUMBNAILS_BUCKET)
      .upload(fileName, file, {
        cacheControl: "3600",
        upsert: true,
      });

    if (error) {
      console.error("Upload error:", error);
      return { error: "アップロードに失敗しました" };
    }

    // 公開URLを取得
    const { data: urlData } = supabase.storage
      .from(BILL_THUMBNAILS_BUCKET)
      .getPublicUrl(data.path);

    return { url: urlData.publicUrl };
  } catch (error) {
    console.error("Upload error:", error);
    return { error: "アップロードに失敗しました" };
  }
}

/**
 * サムネイル画像をSupabase Storageから削除
 */
export async function deleteThumbnail(url: string): Promise<DeleteResult> {
  if (isCredentialsAuth) {
    try {
      const res = await fetch(`/api/files?url=${encodeURIComponent(url)}`, {
        method: "DELETE",
      });
      return res.ok
        ? { success: true }
        : { success: false, error: "削除に失敗しました" };
    } catch (error) {
      console.error("Delete error:", error);
      return { success: false, error: "削除に失敗しました" };
    }
  }
  const supabase = createBrowserClient();

  try {
    const fileName = url.split("/").pop();
    if (!fileName) {
      return { success: false, error: "ファイル名が取得できません" };
    }

    const { error } = await supabase.storage
      .from(BILL_THUMBNAILS_BUCKET)
      .remove([fileName]);

    if (error) {
      console.error("Delete error:", error);
      return { success: false, error: "削除に失敗しました" };
    }

    return { success: true };
  } catch (error) {
    console.error("Delete error:", error);
    return { success: false, error: "削除に失敗しました" };
  }
}
