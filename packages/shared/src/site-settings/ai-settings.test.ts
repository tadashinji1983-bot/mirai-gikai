import { describe, expect, it } from "vitest";
import { isAiEnabled, parseSearchDomains } from "./ai-settings";

describe("isAiEnabled", () => {
  it("「on」のときだけ有効", () => {
    expect(isAiEnabled("on")).toBe(true);
    expect(isAiEnabled("off")).toBe(false);
    expect(isAiEnabled("")).toBe(false);
    expect(isAiEnabled(undefined)).toBe(false);
    expect(isAiEnabled("true")).toBe(false);
  });
});

describe("parseSearchDomains", () => {
  it("空欄は、検索先なし", () => {
    expect(parseSearchDomains("")).toEqual({ domains: [], errors: [] });
  });

  it("1行に1つのドメインを読む", () => {
    const { domains, errors } = parseSearchDomains(
      "town.nakayama.yamagata.jp\nwww.pref.yamagata.jp"
    );
    expect(domains).toEqual(["town.nakayama.yamagata.jp", "www.pref.yamagata.jp"]);
    expect(errors).toEqual([]);
  });

  it("https:// やパスが付いていても、ドメインだけにする", () => {
    const { domains } = parseSearchDomains(
      "https://www.town.nakayama.yamagata.jp/soshiki/gikai/328.html"
    );
    expect(domains).toEqual(["www.town.nakayama.yamagata.jp"]);
  });

  it("空行・メモ行を無視し、重複を除く", () => {
    const { domains } = parseSearchDomains(
      "# 町の公式\n\nTOWN.example.jp\ntown.example.jp\n"
    );
    expect(domains).toEqual(["town.example.jp"]);
  });

  it("形が正しくない行は、行番号つきで返す", () => {
    const { domains, errors } = parseSearchDomains("ok.example.jp\nこれはだめ\nlocalhost");
    expect(domains).toEqual(["ok.example.jp"]);
    expect(errors).toEqual([
      { line: 2, value: "これはだめ" },
      { line: 3, value: "localhost" },
    ]);
  });
});
