import { describe, expect, it } from "vitest";
import { publishStatusAfterReviewChange } from "./review-publish";

describe("publishStatusAfterReviewChange", () => {
  it("チェックを入れると、下書きは公開になる", () => {
    expect(publishStatusAfterReviewChange("draft", true)).toBe("published");
  });

  it("チェックを入れると、近日公開も公開になる", () => {
    expect(publishStatusAfterReviewChange("coming_soon", true)).toBe(
      "published"
    );
  });

  it("チェックを外すと、公開中は下書きに戻る", () => {
    expect(publishStatusAfterReviewChange("published", false)).toBe("draft");
  });

  it("チェックを外しても、近日公開と下書きはそのまま", () => {
    expect(publishStatusAfterReviewChange("coming_soon", false)).toBe(
      "coming_soon"
    );
    expect(publishStatusAfterReviewChange("draft", false)).toBe("draft");
  });
});
