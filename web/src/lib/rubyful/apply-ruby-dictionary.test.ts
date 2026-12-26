// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import {
  applyRubyDictionary,
  DICT_RUBY_ATTRIBUTE,
} from "./apply-ruby-dictionary";

const entries = [
  { word: "村山隆", reading: "むらやまたかし" },
  { word: "中山町", reading: "なかやままち" },
];

function render(html: string): HTMLElement {
  const root = document.createElement("div");
  root.innerHTML = html;
  return root;
}

const rt = (text: string) => `<rt class="rubyful-rt">${text}</rt>`;

describe("applyRubyDictionary", () => {
  it("1つの<ruby>が辞書の言葉に一致したら、読みを辞書の読みに直す", () => {
    const root = render(
      `<p>令和7年度<ruby>中山町${rt("ちゅうざんまち")}</ruby>の決算</p>`
    );
    expect(applyRubyDictionary(root, entries)).toBe(1);
    const ruby = root.querySelector(`ruby[${DICT_RUBY_ATTRIBUTE}]`);
    expect(ruby?.querySelector("rt")?.textContent).toBe("なかやままち");
    expect(ruby?.firstChild?.textContent).toBe("中山町");
    expect(root.textContent).toBe("令和7年度中山町なかやままちの決算");
  });

  it("<ruby>が分かれていても、つなげて一致すれば、1つにまとめる（間の空白も含める）", () => {
    const root = render(
      `<p><ruby>村山${rt("むらやま")}</ruby> <ruby>隆${rt("たかし")}</ruby>、須貝</p>`
    );
    expect(applyRubyDictionary(root, entries)).toBe(1);
    const rubies = root.querySelectorAll("ruby");
    expect(rubies).toHaveLength(1);
    expect(rubies[0].firstChild?.textContent).toBe("村山 隆");
    expect(rubies[0].querySelector("rt")?.textContent).toBe("むらやまたかし");
    expect(root.querySelector("p")?.textContent).toContain("、須貝");
  });

  it("途中で切れている（言葉の一部だけの）ときは、何も変えない", () => {
    const html = `<p><ruby>中山${rt("なかやま")}</ruby>の<ruby>町${rt("まち")}</ruby></p>`;
    const root = render(html);
    expect(applyRubyDictionary(root, entries)).toBe(0);
    expect(root.innerHTML).toBe(html);
  });

  it("言葉より長い<ruby>が一致しないときは、何も変えない", () => {
    const html = `<p><ruby>中山町一般会計${rt("ちゅうざんまちいっぱんかいけい")}</ruby></p>`;
    const root = render(html);
    expect(applyRubyDictionary(root, entries)).toBe(0);
    expect(root.innerHTML).toBe(html);
  });

  it("間に別の要素があるときは、またがって一致させない", () => {
    const html = `<p><ruby>村山${rt("むらやま")}</ruby><b>!</b><ruby>隆${rt("たかし")}</ruby></p>`;
    const root = render(html);
    expect(applyRubyDictionary(root, entries)).toBe(0);
    expect(root.innerHTML).toBe(html);
  });

  it("2回続けて呼んでも、同じ結果になる（直した後のものは、再び処理しない）", () => {
    const root = render(`<p><ruby>中山町${rt("ちゅうざんまち")}</ruby></p>`);
    expect(applyRubyDictionary(root, entries)).toBe(1);
    const once = root.innerHTML;
    expect(applyRubyDictionary(root, entries)).toBe(0);
    expect(root.innerHTML).toBe(once);
  });

  it("ふりがなが非表示のときは、読みを隠した状態で作る", () => {
    const root = render(`<p><ruby>中山町${rt("ちゅうざんまち")}</ruby></p>`);
    applyRubyDictionary(root, entries, { hidden: true });
    expect(root.querySelector("rt")?.classList.contains("hidden")).toBe(true);
  });

  it("辞書が空のときは、何もしない", () => {
    const html = `<p><ruby>中山町${rt("ちゅうざんまち")}</ruby></p>`;
    const root = render(html);
    expect(applyRubyDictionary(root, [])).toBe(0);
    expect(root.innerHTML).toBe(html);
  });
});
