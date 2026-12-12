import { describe, expect, it } from "vitest";
import { buildFilePublicUrl } from "./storage";

describe("buildFilePublicUrl", () => {
  it("末尾スラッシュを除き、バケット名とパスをエンコードする", () => {
    expect(
      buildFilePublicUrl("https://example.com/", "bill-thumbnails", "a b_1.png")
    ).toBe("https://example.com/api/files/bill-thumbnails/a%20b_1.png");
  });

  it("パスの区切りは保ったままエンコードする", () => {
    expect(buildFilePublicUrl("http://x", "b", "dir/日本語.png")).toBe(
      `http://x/api/files/b/dir/${encodeURIComponent("日本語.png")}`
    );
  });
});
