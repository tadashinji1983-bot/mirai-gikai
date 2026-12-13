import { createAdminClient } from "@mirai-gikai/supabase";
import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/features/auth/server/lib/auth-server";
import { BILL_THUMBNAILS_BUCKET } from "@/features/bills-edit/shared/constants";
import { getImageExtension } from "@/features/bills-edit/shared/utils/image-extension";
import { isCredentialsAuth } from "@/lib/auth/auth-mode";

/**
 * サムネイル画像のアップロード・削除（Neon 直結のとき、ブラウザから Supabase Storage に
 * 直接アップロードする代わりに使う）。管理者ログインが必要。
 */

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/gif",
  "image/webp",
]);
const SAFE_PART = /^[A-Za-z0-9_-]*$/;
const SAFE_NAME = /^[A-Za-z0-9._-]+$/;

function disabled() {
  return NextResponse.json({ error: "Not found" }, { status: 404 });
}

export async function POST(request: Request) {
  if (!isCredentialsAuth) return disabled();
  if (!(await getCurrentAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "画像ファイルを選択してください" },
      { status: 400 }
    );
  }
  if (!ALLOWED_TYPES.has(file.type)) {
    return NextResponse.json(
      { error: "PNG・JPEG・GIF・WebP の画像を選択してください" },
      { status: 400 }
    );
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json(
      { error: "ファイルサイズは5MB以下にしてください" },
      { status: 400 }
    );
  }

  const billId = String(form?.get("billId") ?? "") || "new";
  const prefixRaw = String(form?.get("prefix") ?? "");
  if (!SAFE_PART.test(billId) || !SAFE_PART.test(prefixRaw)) {
    return NextResponse.json(
      { error: "パラメータが不正です" },
      { status: 400 }
    );
  }

  const ext = getImageExtension(file.type, file.name);
  const prefix = prefixRaw ? `${prefixRaw}_` : "";
  const fileName = `${prefix}${billId}_${Date.now()}.${ext}`;

  const storage = createAdminClient().storage.from(BILL_THUMBNAILS_BUCKET);
  const { data, error } = await storage.upload(
    fileName,
    await file.arrayBuffer(),
    { contentType: file.type, cacheControl: "3600" }
  );
  if (error || !data) {
    console.error("Upload error:", error);
    return NextResponse.json(
      { error: "アップロードに失敗しました" },
      { status: 500 }
    );
  }
  return NextResponse.json({
    url: storage.getPublicUrl(data.path).data.publicUrl,
  });
}

export async function DELETE(request: Request) {
  if (!isCredentialsAuth) return disabled();
  if (!(await getCurrentAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url).searchParams.get("url") ?? "";
  const name = url.split("?")[0].split("/").pop() ?? "";
  if (!SAFE_NAME.test(name)) {
    return NextResponse.json(
      { error: "ファイル名が取得できません" },
      { status: 400 }
    );
  }
  const { error } = await createAdminClient()
    .storage.from(BILL_THUMBNAILS_BUCKET)
    .remove([name]);
  if (error) {
    return NextResponse.json({ error: "削除に失敗しました" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
