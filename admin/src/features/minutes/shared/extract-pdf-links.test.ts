import { describe, expect, it } from "vitest";
import { extractPdfLinks } from "./extract-pdf-links";

const PAGE = "https://www.town.nakayama.yamagata.jp/soshiki/gikai/2298.html";

describe("extractPdfLinks", () => {
  it("PDFのリンクだけを、文字つきで集める", () => {
    const html = `
      <a href="/material/files/group/17/3kaigirokuR7_6_11.pdf">令和7年6月11日 <span>本会議</span></a>
      <a href="/soshiki/gikai/1.html">別のページ</a>
      <a href='https://www.town.nakayama.yamagata.jp/a/b.PDF'>大文字の拡張子</a>`;
    expect(extractPdfLinks(html, PAGE)).toEqual([
      {
        url: "https://www.town.nakayama.yamagata.jp/material/files/group/17/3kaigirokuR7_6_11.pdf",
        label: "令和7年6月11日 本会議",
      },
      {
        url: "https://www.town.nakayama.yamagata.jp/a/b.PDF",
        label: "大文字の拡張子",
      },
    ]);
  });

  it("町の公式サイト以外・httpのリンクは、捨てる", () => {
    const html = `
      <a href="https://example.com/a.pdf">外部</a>
      <a href="http://www.town.nakayama.yamagata.jp/a.pdf">http</a>`;
    expect(extractPdfLinks(html, PAGE)).toEqual([]);
  });

  it("同じアドレスは1つにまとめ、&amp;と#以降を整える", () => {
    const html = `
      <a href="/a.pdf?x=1&amp;y=2#page=3">1つめ</a>
      <a href="/a.pdf?x=1&y=2">2つめ</a>`;
    const links = extractPdfLinks(html, PAGE);
    expect(links).toHaveLength(1);
    expect(links[0].url).toBe(
      "https://www.town.nakayama.yamagata.jp/a.pdf?x=1&y=2"
    );
  });

  it("リンクがなければ、空", () => {
    expect(extractPdfLinks("<p>なし</p>", PAGE)).toEqual([]);
  });
});
