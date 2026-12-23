import { describe, expect, it } from "vitest";
import { pickArticleContent } from "./pick-article-content";

const base = { content: "詳しい本文", simple_content: "簡単な説明" };

describe("pickArticleContent", () => {
  it("かんたん表示では簡単な説明を返す", () => {
    expect(pickArticleContent(base, "normal")).toBe("簡単な説明");
  });
  it("詳しい表示では本文を返す", () => {
    expect(pickArticleContent(base, "hard")).toBe("詳しい本文");
  });
  it("簡単な説明が空なら、かんたん表示でも本文を返す", () => {
    expect(
      pickArticleContent({ ...base, simple_content: "  " }, "normal")
    ).toBe("詳しい本文");
    expect(
      pickArticleContent({ ...base, simple_content: null }, "normal")
    ).toBe("詳しい本文");
  });
});
