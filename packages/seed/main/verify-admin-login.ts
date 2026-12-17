/**
 * 「GitHub の Secret に入れたパスワード」で、登録済みの管理者がログインできる状態か確認する。
 *
 *   DATABASE_URL="postgresql://…" ADMIN_PASSWORD=… pnpm verify-admin-login
 *
 * パスワードの中身は表示しない（長さと、一致したかどうかだけ表示する）。
 */
import {
  closePgPool,
  countUsersMatchingPassword,
  listUserEmails,
} from "@mirai-gikai/supabase/credentials";

function maskEmail(email: string): string {
  const [local = "", domain = ""] = email.split("@");
  return `${local.slice(0, 1)}***(${local.length}文字)@${domain}`;
}

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL が設定されていません");
  }
  const password = process.env.ADMIN_PASSWORD;
  if (!password) throw new Error("ADMIN_PASSWORD が必要です");

  try {
    const emails = await listUserEmails();
    console.log(`登録済みの管理者: ${emails.map(maskEmail).join(", ")}`);
    console.log(`Secret のパスワードの長さ: ${password.length}文字`);
    const { total, matching } = await countUsersMatchingPassword(password);
    if (matching > 0) {
      console.log(
        `✅ 一致しました（${total}人中${matching}人）。この Secret の値でログインできます`
      );
    } else {
      console.log(
        "⚠️ 一致しません。Secret の値では、ログインできない状態です"
      );
      process.exitCode = 1;
    }
  } finally {
    await closePgPool();
  }
}

main().catch((e) => {
  console.error(`❌ ${e instanceof Error ? e.message : e}`);
  process.exit(1);
});
