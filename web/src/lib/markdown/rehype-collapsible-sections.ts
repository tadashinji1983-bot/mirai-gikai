import type { Element, ElementContent, Root } from "hast";

/** 見出しの先頭につけると、その章を「開閉ボタン」にする目印 */
export const COLLAPSIBLE_MARKER = "▶";

function textOf(node: ElementContent): string {
  if (node.type === "text") return node.value;
  if (node.type === "element") return node.children.map(textOf).join("");
  return "";
}

function isBlankText(node: Root["children"][number] | undefined): boolean {
  return node?.type === "text" && node.value.trim() === "";
}

/**
 * 「## ▶ 見出し」の章を、開閉できる <details> に変換するrehypeプラグイン。
 * rehypeWrapSections の後（h2 の直後に section が並んでいる状態）で使う。
 * 見出しが ▶ で始まらない章は、何も変えない。
 */
export function rehypeCollapsibleSections() {
  return (tree: Root) => {
    const result: Root["children"] = [];
    const children = tree.children;

    for (let i = 0; i < children.length; i++) {
      const child = children[i];
      // 見出しと section の間には、改行だけのテキストが挟まることがある
      let nextIndex = i + 1;
      while (isBlankText(children[nextIndex])) nextIndex += 1;
      const next = children[nextIndex];
      const title =
        child?.type === "element" && child.tagName === "h2"
          ? textOf(child).trim()
          : "";

      if (
        child?.type === "element" &&
        title.startsWith(COLLAPSIBLE_MARKER) &&
        next?.type === "element" &&
        next.tagName === "section"
      ) {
        const summary: Element = {
          type: "element",
          tagName: "summary",
          properties: {},
          children: [
            {
              type: "text",
              value: title.slice(COLLAPSIBLE_MARKER.length).trim(),
            },
          ],
        };
        result.push({
          type: "element",
          tagName: "details",
          properties: {},
          children: [summary, next],
        });
        i = nextIndex; // section は details に入れたので、そこまで飛ばす
      } else if (child) {
        result.push(child);
      }
    }
    tree.children = result;
  };
}
