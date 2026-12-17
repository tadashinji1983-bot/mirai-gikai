import type { Root } from "hast";
import { describe, expect, it } from "vitest";
import { rehypeCollapsibleSections } from "./rehype-collapsible-sections";

const h2 = (text: string) => ({
  type: "element" as const,
  tagName: "h2",
  properties: {},
  children: [{ type: "text" as const, value: text }],
});
const section = (text: string) => ({
  type: "element" as const,
  tagName: "section",
  properties: {},
  children: [
    {
      type: "element" as const,
      tagName: "p",
      properties: {},
      children: [{ type: "text" as const, value: text }],
    },
  ],
});

function run(tree: Root): Root {
  rehypeCollapsibleSections()(tree);
  return tree;
}

describe("rehypeCollapsibleSections", () => {
  it("▶ で始まる章を details に変換し、見出しは summary になる", () => {
    const tree = run({
      type: "root",
      children: [h2("▶ 監査委員の意見を見る"), section("本文")],
    });
    expect(tree.children).toHaveLength(1);
    const details = tree.children[0];
    expect(details).toMatchObject({ type: "element", tagName: "details" });
    if (details?.type !== "element") throw new Error("details expected");
    expect(details.children[0]).toMatchObject({
      tagName: "summary",
      children: [{ type: "text", value: "監査委員の意見を見る" }],
    });
    expect(details.children[1]).toMatchObject({ tagName: "section" });
  });

  it("見出しと section の間に改行のテキストがあっても変換できる", () => {
    const tree = run({
      type: "root",
      children: [
        h2("▶ 開く"),
        { type: "text", value: "\n" },
        section("本文"),
        { type: "text", value: "\n" },
        h2("次"),
      ],
    });
    expect(
      tree.children.map((c) => (c.type === "element" ? c.tagName : c.type))
    ).toEqual(["details", "text", "h2"]);
  });

  it("▶ がない章は変えない", () => {
    const tree = run({
      type: "root",
      children: [h2("通常の見出し"), section("本文")],
    });
    expect(
      tree.children.map((c) => (c.type === "element" ? c.tagName : c.type))
    ).toEqual(["h2", "section"]);
  });

  it("▶ の見出しの後ろに section がなければ変えない", () => {
    const tree = run({ type: "root", children: [h2("▶ 開閉")] });
    expect(tree.children).toHaveLength(1);
    expect(tree.children[0]).toMatchObject({ tagName: "h2" });
  });

  it("前後の章はそのまま残る", () => {
    const tree = run({
      type: "root",
      children: [
        h2("最初"),
        section("A"),
        h2("▶ 開く"),
        section("B"),
        h2("最後"),
        section("C"),
      ],
    });
    expect(
      tree.children.map((c) => (c.type === "element" ? c.tagName : c.type))
    ).toEqual(["h2", "section", "details", "h2", "section"]);
  });
});
