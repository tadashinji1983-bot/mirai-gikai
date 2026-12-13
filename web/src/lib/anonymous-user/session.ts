import { signToken, verifyToken } from "@mirai-gikai/supabase/session";

/**
 * 訪問者ID（匿名）。ログイン不要で、AI チャットの利用上限・インタビュー・
 * 「参考になった」ボタンなどを訪問者ごとに区別するために使う。
 * 署名つきCookie（HttpOnly）に UUID を入れるだけで、個人情報は持たない。
 * edge の middleware でも使えるよう Web Crypto だけで書いてある。
 */

export const VISITOR_COOKIE = "mirai_visitor";
export const VISITOR_TTL_SECONDS = 60 * 60 * 24 * 365;

export const VISITOR_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: VISITOR_TTL_SECONDS,
};

/** Neon 直結（DATABASE_URL あり）のときだけ、この仕組みを使う */
export const usesVisitorCookie =
  process.env.NEXT_PUBLIC_AUTH_MODE === "credentials";

function getSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error(
      "環境変数 AUTH_SECRET（32文字以上のランダムな文字列）が設定されていません"
    );
  }
  return secret;
}

export async function createVisitorToken(
  id: string,
  nowSeconds: number = Math.floor(Date.now() / 1000)
): Promise<string> {
  return signToken(
    { sub: id, exp: nowSeconds + VISITOR_TTL_SECONDS },
    getSecret()
  );
}

/** Cookie の値から訪問者IDを取り出す。不正・期限切れは null */
export async function readVisitorId(
  token: string | undefined | null
): Promise<string | null> {
  if (!token) return null;
  const payload = await verifyToken<{ exp: number; sub?: string }>(
    token,
    getSecret()
  );
  return typeof payload?.sub === "string" ? payload.sub : null;
}
