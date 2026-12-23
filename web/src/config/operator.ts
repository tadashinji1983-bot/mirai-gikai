/**
 * このサイトの運営者の情報。公開してよい内容だけを、Vercel の環境変数に設定する。
 *   NEXT_PUBLIC_OPERATOR_NAME     運営者名（個人名・団体名）
 *   NEXT_PUBLIC_OPERATOR_CONTACT  問い合わせ先（メールアドレスなど）
 * 未設定のあいだは、利用規約・プライバシーポリシーに「準備中」と表示する。
 */
export const OPERATOR = {
  name: process.env.NEXT_PUBLIC_OPERATOR_NAME,
  contact: process.env.NEXT_PUBLIC_OPERATOR_CONTACT,
};
