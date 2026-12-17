import { getPgPool } from "../pg/pool";
import { DUMMY_HASH, hashPassword, verifyPassword } from "./password";

/**
 * 運営者アカウント（auth.users）の読み書き。サーバー専用。
 * 列名は Supabase の auth.users と同じにしてあるので、既存の
 * get_admin_users() などの DB 関数がそのまま使える。
 */

export interface AuthUser {
  id: string;
  email: string;
  app_metadata: { roles?: string[]; provider?: string };
  user_metadata: Record<string, unknown>;
  created_at: string;
  last_sign_in_at: string | null;
}

const COLUMNS =
  "id, email, raw_app_meta_data as app_metadata, raw_user_meta_data as user_metadata, created_at, last_sign_in_at";

function rowToUser(r: Record<string, unknown>): AuthUser {
  return {
    id: r.id as string,
    email: r.email as string,
    app_metadata: (r.app_metadata as AuthUser["app_metadata"]) ?? {},
    user_metadata: (r.user_metadata as Record<string, unknown>) ?? {},
    created_at: new Date(r.created_at as string).toISOString(),
    last_sign_in_at: r.last_sign_in_at
      ? new Date(r.last_sign_in_at as string).toISOString()
      : null,
  };
}

export async function findUserById(id: string): Promise<AuthUser | null> {
  const res = await getPgPool().query(
    `select ${COLUMNS} from auth.users where id = $1`,
    [id]
  );
  return res.rows[0] ? rowToUser(res.rows[0]) : null;
}

export async function createUser(params: {
  email: string;
  password: string;
  roles?: string[];
}): Promise<AuthUser> {
  const hash = await hashPassword(params.password);
  try {
    const res = await getPgPool().query(
      `insert into auth.users (email, encrypted_password, raw_app_meta_data)
       values (lower($1), $2, $3::jsonb) returning ${COLUMNS}`,
      [
        params.email.trim(),
        hash,
        JSON.stringify({ provider: "email", roles: params.roles ?? [] }),
      ]
    );
    return rowToUser(res.rows[0]);
  } catch (e) {
    if ((e as { code?: string }).code === "23505") {
      throw Object.assign(new Error("A user with this email already exists"), {
        code: "email_exists",
      });
    }
    throw e;
  }
}

/** 既存ユーザーのパスワードを入れ替える。ユーザーがいなければ false */
export async function setUserPassword(
  email: string,
  password: string
): Promise<boolean> {
  const hash = await hashPassword(password);
  const res = await getPgPool().query(
    "update auth.users set encrypted_password = $2 where email = lower($1)",
    [email.trim(), hash]
  );
  return (res.rowCount ?? 0) > 0;
}

/** 登録済みの全ユーザーのうち、このパスワードで入れる人の数（確認用） */
export async function countUsersMatchingPassword(
  password: string
): Promise<{ total: number; matching: number }> {
  const res = await getPgPool().query(
    "select encrypted_password from auth.users"
  );
  let matching = 0;
  for (const row of res.rows) {
    if (await verifyPassword(password, row.encrypted_password as string)) {
      matching += 1;
    }
  }
  return { total: res.rows.length, matching };
}

/** 登録済みメールアドレス（一覧表示用） */
export async function listUserEmails(): Promise<string[]> {
  const res = await getPgPool().query(
    "select email from auth.users order by created_at"
  );
  return res.rows.map((r) => r.email as string);
}

export async function deleteUser(id: string): Promise<void> {
  await getPgPool().query("delete from auth.users where id = $1", [id]);
}

/** メールとパスワードを確認する。成功時のみユーザーを返す */
export async function verifyLogin(
  email: string,
  password: string
): Promise<AuthUser | null> {
  const res = await getPgPool().query(
    `select ${COLUMNS}, encrypted_password from auth.users where email = lower($1)`,
    [email.trim()]
  );
  const row = res.rows[0];
  // ユーザーが存在しなくても同じだけ計算し、時間差でメールの有無が分からないようにする
  const ok = await verifyPassword(
    password,
    (row?.encrypted_password as string | undefined) ?? DUMMY_HASH
  );
  if (!row || !ok) return null;
  await getPgPool().query(
    "update auth.users set last_sign_in_at = now() where id = $1",
    [row.id]
  );
  return rowToUser(row);
}
