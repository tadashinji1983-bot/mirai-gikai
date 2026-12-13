import "client-only";
import { createBrowserClient } from "@mirai-gikai/supabase";
import { isCredentialsAuth } from "@/lib/auth/auth-mode";
import { checkAdminPermission } from "@/lib/auth/permissions";

// Supabase のクライアントは使うときに作る（Neon 直結時は Supabase の環境変数が無い）
let supabaseClient: ReturnType<typeof createBrowserClient> | undefined;
function getSupabase() {
  supabaseClient ??= createBrowserClient();
  return supabaseClient;
}

const LOGIN_FAILED =
  "ログインに失敗しました。メールアドレスとパスワードを確認してください。";

async function signInWithCredentials(email: string, password: string) {
  const res = await fetch("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as {
      error?: string;
    } | null;
    throw new Error(body?.error ?? LOGIN_FAILED);
  }
  return { user: null, session: null };
}

export async function signIn(email: string, password: string) {
  if (isCredentialsAuth) {
    return signInWithCredentials(email, password);
  }

  const auth = getSupabase().auth;
  const { data, error } = await auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    throw new Error(LOGIN_FAILED);
  }

  if (!checkAdminPermission(data.user)) {
    await auth.signOut();
    throw new Error("管理者権限がありません。アクセスが拒否されました。");
  }

  return data;
}

export async function signInWithGoogle() {
  if (isCredentialsAuth) {
    throw new Error("この環境では Google ログインは使えません。");
  }
  const { error } = await getSupabase().auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${window.location.origin}/api/auth/callback`,
    },
  });

  if (error) {
    throw new Error("Googleログインに失敗しました。");
  }
}

export async function signOut() {
  if (isCredentialsAuth) {
    const res = await fetch("/api/auth/logout", { method: "POST" });
    if (!res.ok) throw new Error("ログアウトに失敗しました。");
    return;
  }
  const { error } = await getSupabase().auth.signOut();
  if (error) {
    throw new Error("ログアウトに失敗しました。");
  }
}

export async function getCurrentUser() {
  if (isCredentialsAuth) {
    const res = await fetch("/api/auth/me");
    if (!res.ok) throw new Error("ユーザー情報の取得に失敗しました。");
    return (
      (await res.json()) as { user: { id: string; email: string } | null }
    ).user;
  }
  const {
    data: { user },
    error,
  } = await getSupabase().auth.getUser();
  if (error) {
    throw new Error(`ユーザー情報の取得に失敗しました。${error}`);
  }
  return user;
}
