import { Pool } from "pg";

const globalForPool = globalThis as unknown as { __miraiPgPool?: Pool };

/** DATABASE_URL（Neon の接続文字列）につなぐ共有プール。開発時の再読み込みでも増やさない */
export function getPgPool(): Pool {
  if (!globalForPool.__miraiPgPool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("DATABASE_URL が設定されていません");
    }
    globalForPool.__miraiPgPool = new Pool({
      connectionString,
      // Neon の pooler（-pooler ホスト）を使う前提で、1 インスタンスあたりの接続は少なめ
      max: Number(process.env.DATABASE_POOL_MAX ?? 5),
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 10_000,
    });
    // 日時の JSON 表記（+00:00）を Supabase と揃えるため UTC に固定する。
    // Neon の標準も UTC なので、pooler 経由で SET が効かない場合でも結果は同じ。
    globalForPool.__miraiPgPool.on("connect", (client) => {
      client.query("set time zone 'UTC'").catch(() => {});
    });
  }
  return globalForPool.__miraiPgPool;
}

/** スクリプト（シードなど）が終了できるよう、接続を閉じる */
export async function closePgPool(): Promise<void> {
  const pool = globalForPool.__miraiPgPool;
  globalForPool.__miraiPgPool = undefined;
  await pool?.end();
}
