import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  createAdminSessionToken,
  readAdminSessionToken,
} from "./credentials-session";

describe("credentials-session", () => {
  const original = process.env.AUTH_SECRET;
  beforeEach(() => {
    process.env.AUTH_SECRET = "x".repeat(40);
  });
  afterEach(() => {
    process.env.AUTH_SECRET = original;
  });

  it("作ったトークンからユーザーIDと権限を読める", async () => {
    const token = await createAdminSessionToken({ id: "u1", roles: ["admin"] });
    expect(await readAdminSessionToken(token)).toEqual({
      id: "u1",
      roles: ["admin"],
    });
  });

  it("期限切れ・改ざん・空は null", async () => {
    const expired = await createAdminSessionToken(
      { id: "u1", roles: ["admin"] },
      1000
    );
    expect(await readAdminSessionToken(expired)).toBeNull();
    expect(await readAdminSessionToken("broken")).toBeNull();
    expect(await readAdminSessionToken(undefined)).toBeNull();
  });

  it("AUTH_SECRET が短い・未設定ならエラー", async () => {
    process.env.AUTH_SECRET = "short";
    await expect(
      createAdminSessionToken({ id: "u1", roles: [] })
    ).rejects.toThrow("AUTH_SECRET");
  });
});
