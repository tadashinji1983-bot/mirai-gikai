import { createAdminClient as createBaseAdminClient } from "@mirai-gikai/supabase";

export type AdminClient = ReturnType<typeof createAdminClient>;

/** 接続先が自分のパソコン（localhost）かを判定する */
export function isLocalHostUrl(rawUrl: string | undefined): boolean {
  if (!rawUrl) return false;
  let hostname: string;
  try {
    hostname = new URL(rawUrl).hostname;
  } catch {
    return false;
  }
  const host = hostname.replace(/^\[|\]$/g, "").toLowerCase();
  return host === "localhost" || host === "::1" || /^127(\.\d{1,3}){3}$/.test(host);
}

/**
 * シードは既存データを全部消してから入れ直す。
 * Neon（DATABASE_URL）につなぐときは、うっかり本番に流さないよう、
 * localhost 以外では SEED_ALLOW_REMOTE=1 を明示しない限り中止する。
 */
export function assertSafeSeedTarget(): void {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) return; // Supabase（従来どおり）
  if (isLocalHostUrl(databaseUrl) || process.env.SEED_ALLOW_REMOTE === "1") {
    return;
  }
  throw new Error(
    "シードは既存データを全部消します。DATABASE_URL が localhost 以外のため中止しました。" +
      "本当に実行する場合は SEED_ALLOW_REMOTE=1 を付けてください。"
  );
}

export function createAdminClient() {
  assertSafeSeedTarget();
  return createBaseAdminClient();
}

const TABLES_TO_CLEAR = [
  "interview_report",
  "interview_messages",
  "interview_sessions",
  "interview_questions",
  "interview_configs",
  "mirai_stances",
  "chats",
  "bill_contents",
  "bills_tags",
  "bills",
  "tags",
  "diet_sessions",
] as const;

export async function clearAllData(supabase: AdminClient) {
  console.log("🧹 Clearing existing data...");

  for (const table of TABLES_TO_CLEAR) {
    await supabase
      .from(table)
      .delete()
      .neq("id", "00000000-0000-0000-0000-000000000000");
  }

  console.log("✅ Cleared existing data");
}
