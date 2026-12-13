import type { Queryable } from "./metadata";

/**
 * Supabase Storage の `from(bucket).upload / getPublicUrl / remove` と同じ書き方で、
 * 画像を file_objects テーブルに保存する簡易ストレージ（Neon 直結用）。
 * 配信は公開側アプリの /api/files/<bucket>/<name>。
 */

type UploadBody = ArrayBuffer | ArrayBufferView | Blob;

async function toBuffer(body: UploadBody): Promise<Buffer> {
  if (body instanceof Blob) return Buffer.from(await body.arrayBuffer());
  if (ArrayBuffer.isView(body)) {
    return Buffer.from(body.buffer, body.byteOffset, body.byteLength);
  }
  return Buffer.from(body);
}

/** パスの各区切りをエンコードして URL にする */
export function buildFilePublicUrl(
  baseUrl: string,
  bucket: string,
  path: string
): string {
  const encoded = path.split("/").map(encodeURIComponent).join("/");
  return `${baseUrl.replace(/\/+$/, "")}/api/files/${encodeURIComponent(bucket)}/${encoded}`;
}

export function createPgStorage(db: Queryable) {
  const baseUrl = () => process.env.NEXT_PUBLIC_WEB_URL || "http://localhost:3000";

  return {
    from(bucket: string) {
      return {
        async upload(
          path: string,
          body: UploadBody,
          options?: { contentType?: string; upsert?: boolean }
        ) {
          try {
            const data = await toBuffer(body);
            const contentType =
              options?.contentType ||
              (body instanceof Blob && body.type) ||
              "application/octet-stream";
            const sql = options?.upsert
              ? `insert into public.file_objects (bucket, name, content_type, data)
                 values ($1, $2, $3, $4)
                 on conflict (bucket, name)
                 do update set content_type = excluded.content_type, data = excluded.data
                 returning name`
              : `insert into public.file_objects (bucket, name, content_type, data)
                 values ($1, $2, $3, $4)
                 on conflict (bucket, name) do nothing returning name`;
            const res = await db.query(sql, [bucket, path, contentType, data]);
            if (res.rows.length === 0) {
              return {
                data: null,
                error: { message: "The resource already exists" },
              };
            }
            return {
              data: { path, id: path, fullPath: `${bucket}/${path}` },
              error: null,
            };
          } catch (e) {
            return { data: null, error: { message: (e as Error).message } };
          }
        },

        getPublicUrl(path: string) {
          return {
            data: { publicUrl: buildFilePublicUrl(baseUrl(), bucket, path) },
          };
        },

        async remove(paths: string[]) {
          try {
            await db.query(
              "delete from public.file_objects where bucket = $1 and name = any($2)",
              [bucket, paths]
            );
            return { data: paths.map((name) => ({ name })), error: null };
          } catch (e) {
            return { data: null, error: { message: (e as Error).message } };
          }
        },
      };
    },
  };
}
