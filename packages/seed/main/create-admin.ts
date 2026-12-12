/**
 * 管理画面にログインできる管理者アカウントを作る（Neon 直結用）。
 *
 *   DATABASE_URL="postgresql://…" pnpm create-admin メールアドレス パスワード
 *
 * メール・パスワードは環境変数 ADMIN_EMAIL / ADMIN_PASSWORD でも渡せる
 * （シェルの履歴にパスワードを残したくない場合）。
 */
import {
  closePgPool,
  createUser,
} from "@mirai-gikai/supabase/credentials";

const MIN_PASSWORD_LENGTH = 12;

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL が設定されていません");
  }
  const email = process.env.ADMIN_EMAIL || process.argv[2];
  const password = process.env.ADMIN_PASSWORD || process.argv[3];
  if (!email || !password) {
    throw new Error(
      "使い方: DATABASE_URL=… pnpm create-admin <メールアドレス> <パスワード>"
    );
  }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    throw new Error("メールアドレスの形式が正しくありません");
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new Error(`パスワードは${MIN_PASSWORD_LENGTH}文字以上にしてください`);
  }

  try {
    await createUser({ email, password, roles: ["admin"] });
    console.log(`✅ 管理者を作成しました: ${email}`);
  } catch (e) {
    if ((e as { code?: string }).code === "email_exists") {
      console.log(`ℹ️  すでに登録されています: ${email}`);
      return;
    }
    throw e;
  } finally {
    await closePgPool();
  }
}

main().catch((e) => {
  console.error(`❌ ${e instanceof Error ? e.message : e}`);
  process.exit(1);
});
