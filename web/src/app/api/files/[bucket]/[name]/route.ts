import { createAdminClient } from "@mirai-gikai/supabase";
import { NextResponse } from "next/server";

/**
 * 画像の配信（Neon 直結のとき、Supabase Storage の代わり）。
 * file_objects に保存した画像を、公開バケットに限って返す。
 */

const PUBLIC_BUCKETS = new Set(["bill-thumbnails"]);
const SAFE_NAME = /^[A-Za-z0-9._-]+$/;
// SVG は配信しない（同一オリジンでスクリプトが動くのを避ける）
const ALLOWED_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/gif",
  "image/webp",
  "image/avif",
]);

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ bucket: string; name: string }> }
) {
  const { bucket, name } = await params;
  if (!PUBLIC_BUCKETS.has(bucket) || !SAFE_NAME.test(name)) {
    return new NextResponse("Not found", { status: 404 });
  }

  const supabase = createAdminClient();
  // bytea は JSON だと扱いにくいので、直接 SQL で取得する
  const { data, error } = await supabase.rpc("get_file_object", {
    p_bucket: bucket,
    p_name: name,
  });
  if (error || !data) {
    return new NextResponse("Not found", { status: 404 });
  }

  const row = data as { content_type: string; data_base64: string };
  if (!ALLOWED_TYPES.has(row.content_type)) {
    return new NextResponse("Not found", { status: 404 });
  }

  return new NextResponse(Buffer.from(row.data_base64, "base64"), {
    headers: {
      "Content-Type": row.content_type,
      // ファイル名にアップロード時刻が入っており、同じ名前は上書きされない前提
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}
