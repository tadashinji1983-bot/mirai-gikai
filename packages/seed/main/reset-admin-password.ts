/**
 * 管理者のパスワードを入れ替える（Neon 直結用）。
 *
 *   DATABASE_URL="postgresql://…" ADMIN_EMAIL=… ADMIN_PASSWORD=… pnpm reset-admin-password
 *
 * メールアドレスが見つからないときは、登録済みのメールを伏せ字で表示する。
 */
import {
  closePgPool,
  listUserEmails,
  setUserPassword,
} from "@mirai-gikai/supabase/credentials";

const MIN_PASSWORD_LENGTH = 12;

/** a***@example.com のように、先頭1文字とドメインだけ見せる */
function maskEmail(email: string): string {
  const [local = "", domain = ""] = email.split("@");
  return `${local.slice(0, 1)}***@${domain}`;
}

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL が設定されていません");
  }
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) {
    throw new Error("ADMIN_EMAIL と ADMIN_PASSWORD が必要です");
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new Error(`パスワードは${MIN_PASSWORD_LENGTH}文字以上にしてください`);
  }
  if (password !== password.trim()) {
    throw new Error("パスワードの前後に空白が入っています。取り除いてください");
  }

  try {
    if (await setUserPassword(email, password)) {
      console.log(`✅ パスワードを入れ替えました: ${email.trim()}`);
      return;
    }
    const emails = await listUserEmails();
    console.error(
      `❌ そのメールアドレスは登録されていません。登録済み: ${
        emails.length > 0 ? emails.map(maskEmail).join(", ") : "（なし）"
      }`
    );
    process.exitCode = 1;
  } finally {
    await closePgPool();
  }
}

main().catch((e) => {
  console.error(`❌ ${e instanceof Error ? e.message : e}`);
  process.exit(1);
});
