import { createAdminClient } from "@mirai-gikai/supabase";
import { verifyLogin } from "@mirai-gikai/supabase/credentials";
import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isCredentialsAuth } from "@/lib/auth/auth-mode";
import {
  ADMIN_SESSION_COOKIE,
  ADMIN_SESSION_COOKIE_OPTIONS,
  createAdminSessionToken,
} from "@/lib/auth/credentials-session";
import { checkAdminPermission } from "@/lib/auth/permissions";

const bodySchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS_PER_WINDOW = 10;

/** 同じ接続元からの試行回数を 15 分ごとに数える（総当たり対策） */
async function isWithinRateLimit(request: NextRequest): Promise<boolean> {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const windowStart = new Date(
    Math.floor(Date.now() / WINDOW_MS) * WINDOW_MS
  ).toISOString();
  const { data, error } = await createAdminClient().rpc(
    "increment_api_rate_limit",
    {
      p_key: `admin-login:${ip}`,
      p_window_start: windowStart,
      p_limit: MAX_ATTEMPTS_PER_WINDOW,
    }
  );
  if (error) throw new Error(error.message);
  return data === true;
}

export async function POST(request: NextRequest) {
  if (!isCredentialsAuth) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          "ログインに失敗しました。メールアドレスとパスワードを確認してください。",
      },
      { status: 400 }
    );
  }

  try {
    if (!(await isWithinRateLimit(request))) {
      return NextResponse.json(
        {
          error:
            "ログインの試行回数が多すぎます。しばらく待ってからやり直してください。",
        },
        { status: 429 }
      );
    }

    const user = await verifyLogin(parsed.data.email, parsed.data.password);
    if (!user) {
      return NextResponse.json(
        {
          error:
            "ログインに失敗しました。メールアドレスとパスワードを確認してください。",
        },
        { status: 401 }
      );
    }
    if (!checkAdminPermission(user as never)) {
      return NextResponse.json(
        { error: "管理者権限がありません。アクセスが拒否されました。" },
        { status: 403 }
      );
    }

    const token = await createAdminSessionToken({
      id: user.id,
      roles: user.app_metadata.roles ?? [],
    });
    const response = NextResponse.json({ ok: true });
    response.cookies.set(
      ADMIN_SESSION_COOKIE,
      token,
      ADMIN_SESSION_COOKIE_OPTIONS
    );
    return response;
  } catch (e) {
    console.error("Login error:", e);
    return NextResponse.json(
      { error: "ログイン処理中にエラーが発生しました。" },
      { status: 500 }
    );
  }
}
