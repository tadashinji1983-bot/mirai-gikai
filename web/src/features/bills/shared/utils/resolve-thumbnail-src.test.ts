import { describe, expect, it } from "vitest";
import {
  DEFAULT_BILL_THUMBNAIL_SRC,
  resolveThumbnailSrc,
} from "./resolve-thumbnail-src";

describe("resolveThumbnailSrc", () => {
  it("設定済みのURLはそのまま返す", () => {
    expect(resolveThumbnailSrc("/api/files/bill-thumbnails/a.webp")).toBe(
      "/api/files/bill-thumbnails/a.webp"
    );
  });

  it.each([null, undefined, ""])("%s のときは既定の画像を返す", (value) => {
    expect(resolveThumbnailSrc(value)).toBe(DEFAULT_BILL_THUMBNAIL_SRC);
  });
});
