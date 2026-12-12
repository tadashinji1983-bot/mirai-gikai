/**
 * 認証方式。
 * - credentials: Neon 直結（DATABASE_URL あり）。メール＋パスワード、署名つきCookie
 * - supabase: 従来の Supabase Auth（Google ログインも可）
 * next.config.ts が DATABASE_URL の有無から自動で決める。
 */
export const isCredentialsAuth =
  process.env.NEXT_PUBLIC_AUTH_MODE === "credentials";
