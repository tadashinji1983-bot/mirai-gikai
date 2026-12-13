import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createVisitorToken, readVisitorId } from "./session";

describe("visitor session", () => {
  const original = process.env.AUTH_SECRET;
  beforeEach(() => {
    process.env.AUTH_SECRET = "y".repeat(40);
  });
  afterEach(() => {
    process.env.AUTH_SECRET = original;
  });

  it("作ったトークンから訪問者IDを読める", async () => {
    const id = crypto.randomUUID();
    expect(await readVisitorId(await createVisitorToken(id))).toBe(id);
  });

  it("期限切れ・改ざん・空は null", async () => {
    expect(await readVisitorId(await createVisitorToken("a", 1000))).toBeNull();
    expect(await readVisitorId("x.y")).toBeNull();
    expect(await readVisitorId(undefined)).toBeNull();
  });
});
