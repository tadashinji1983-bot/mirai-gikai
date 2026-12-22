import { describe, expect, it } from "vitest";
import { articleAnchorId } from "./article-anchor";

describe("articleAnchorId", () => {
  it("スラッグに article- を付ける", () => {
    expect(articleAnchorId("gq-tamiya")).toBe("article-gq-tamiya");
  });
});
