import { describe, expect, it } from "vitest";
import { signToken, verifyToken } from "./token";

const SECRET = "test-secret-0123456789";

describe("signToken / verifyToken", () => {
  it("署名したトークンを検証して中身を取り出せる", async () => {
    const token = await signToken({ sub: "u1", exp: 2_000_000_000 }, SECRET);
    const payload = await verifyToken<{ sub: string; exp: number }>(
      token,
      SECRET,
      1_900_000_000
    );
    expect(payload?.sub).toBe("u1");
  });

  it("期限切れは null", async () => {
    const token = await signToken({ sub: "u1", exp: 1000 }, SECRET);
    expect(await verifyToken(token, SECRET, 1001)).toBeNull();
  });

  it("別のシークレットや改ざんは null", async () => {
    const token = await signToken({ sub: "u1", exp: 2_000_000_000 }, SECRET);
    expect(await verifyToken(token, "other-secret", 1)).toBeNull();

    const [body, sig] = token.split(".");
    const forged = btoa(JSON.stringify({ sub: "admin", exp: 2_000_000_000 }))
      .replace(/=+$/, "");
    expect(await verifyToken(`${forged}.${sig}`, SECRET, 1)).toBeNull();
    expect(await verifyToken(`${body}.AAAA`, SECRET, 1)).toBeNull();
  });

  it("空・形式不正は null", async () => {
    expect(await verifyToken(undefined, SECRET)).toBeNull();
    expect(await verifyToken("", SECRET)).toBeNull();
    expect(await verifyToken("abc", SECRET)).toBeNull();
    expect(await verifyToken("a.b.c", SECRET)).toBeNull();
  });

  it("シークレットが空なら署名できない", async () => {
    await expect(signToken({ exp: 1 }, "")).rejects.toThrow();
  });
});
