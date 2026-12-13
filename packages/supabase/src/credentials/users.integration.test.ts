/**
 * 実DBに対する運営者アカウントのテスト。DATABASE_URL が無ければ skip。
 */
import { afterAll, describe, expect, it } from "vitest";
import { getPgPool } from "../pg/pool";
import { createAdminClient } from "../admin";
import { createUser, deleteUser, findUserById, verifyLogin } from "./users";

describe.skipIf(!process.env.DATABASE_URL)("運営者アカウント（実DB）", () => {
  const email = `cred-test-${Date.now()}@example.com`;
  const created: string[] = [];

  afterAll(async () => {
    for (const id of created) await deleteUser(id);
    await getPgPool().end();
  });

  it("作成 → ログイン → 取得 → get_admin_users に出る → 削除", async () => {
    const user = await createUser({
      email: email.toUpperCase(),
      password: "pw-123456",
      roles: ["admin"],
    });
    created.push(user.id);
    expect(user.email).toBe(email); // 小文字に揃える
    expect(user.app_metadata.roles).toEqual(["admin"]);

    expect(await verifyLogin(email, "wrong")).toBeNull();
    expect(await verifyLogin("nobody@example.com", "pw-123456")).toBeNull();

    const ok = await verifyLogin(email.toUpperCase(), "pw-123456");
    expect(ok?.id).toBe(user.id);
    expect(ok?.last_sign_in_at).toBeNull(); // 更新前の行を返す（更新は別クエリ）
    expect((await findUserById(user.id))?.last_sign_in_at).not.toBeNull();

    const { data, error } = await createAdminClient().rpc("get_admin_users");
    expect(error).toBeNull();
    expect((data as { id: string }[]).some((u) => u.id === user.id)).toBe(true);

    await deleteUser(user.id);
    created.pop();
    expect(await findUserById(user.id)).toBeNull();
  });

  it("同じメールで2回作ると email_exists", async () => {
    const u = await createUser({ email: `dup-${email}`, password: "pw-123456" });
    created.push(u.id);
    await expect(
      createUser({ email: `dup-${email}`, password: "pw-123456" })
    ).rejects.toMatchObject({ code: "email_exists" });
  });
});
