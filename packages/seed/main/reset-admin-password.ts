/**
 * 管理者のパスワードを入れ替える（Neon 直結用）。
 *
 *   DATABASE_URL="postgresql://…" ADMIN_EMAIL=… ADMIN_PASSWORD=… pnpm reset-admin-password
 *
 * ADMIN_EMAIL を空にした場合は、登録済みの管理者がちょうど1人のときに限り、その人を対象にする。
 * メールアドレスが見つからないときは、登録済みのメールを伏せ字（文字数つき）で表示する。
 */
import {
  closePgPool,
  listUserEmails,
  setUserPassword,
} from "@mirai-gikai/supabase/credentials";

const MIN_PASSWORD_LENGTH = 12;

/** t***(15文字)@gmail.com のように、先頭1文字・文字数・ドメインだけ見せる */
function maskEmail(email: string): string {
  const [local = "", domain = ""] = email.split("@");
  return `${local.slice(0, 1)}***(${local.length}文字)@${domain}`;
}

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL が設定されていません");
  }
  const inputEmail = (process.env.ADMIN_EMAIL ?? "").trim();
  const password = process.env.ADMIN_PASSWORD;
  if (!password) {
    throw new Error("ADMIN_PASSWORD が必要です");
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new Error(`パスワードは${MIN_PASSWORD_LENGTH}文字以上にしてください`);
  }
  if (password !== password.trim()) {
    throw new Error("パスワードの前後に空白が入っています。取り除いてください");
  }

  try {
    let email = inputEmail;
    if (!email) {
      const emails = await listUserEmails();
      if (emails.length !== 1) {
        throw new Error(
          `ADMIN_EMAIL が空のときは、管理者がちょうど1人の場合だけ使えます（現在 ${emails.length} 人）`
        );
      }
      email = emails[0] as string;
      console.log(`登録済みの管理者（${maskEmail(email)}）を対象にします`);
    }
    if (await setUserPassword(email, password)) {
      console.log(`✅ パスワードを入れ替えました: ${maskEmail(email)}`);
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
