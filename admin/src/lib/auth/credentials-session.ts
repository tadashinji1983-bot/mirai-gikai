import { signToken, verifyToken } from "@mirai-gikai/supabase/session";

/**
 * 管理画面のログイン状態（署名つきCookie）。edge の middleware でも使えるよう
 * Web Crypto だけで書いてある。ユーザーの存在確認は Node 側（auth.ts）で行う。
 */

export const ADMIN_SESSION_COOKIE = "admin_session";
export const ADMIN_SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

export const ADMIN_SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: ADMIN_SESSION_TTL_SECONDS,
};

export interface AdminSession {
  id: string;
  roles: string[];
}

function getSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error(
      "環境変数 AUTH_SECRET（32文字以上のランダムな文字列）が設定されていません"
    );
  }
  return secret;
}

export async function createAdminSessionToken(
  session: AdminSession,
  nowSeconds: number = Math.floor(Date.now() / 1000)
): Promise<string> {
  return signToken(
    {
      sub: session.id,
      roles: session.roles,
      exp: nowSeconds + ADMIN_SESSION_TTL_SECONDS,
    },
    getSecret()
  );
}

export async function readAdminSessionToken(
  token: string | undefined | null
): Promise<AdminSession | null> {
  if (!token) return null;
  const payload = await verifyToken<{
    exp: number;
    sub?: string;
    roles?: string[];
  }>(token, getSecret());
  if (!payload || typeof payload.sub !== "string") return null;
  return {
    id: payload.sub,
    roles: Array.isArray(payload.roles) ? payload.roles : [],
  };
}
