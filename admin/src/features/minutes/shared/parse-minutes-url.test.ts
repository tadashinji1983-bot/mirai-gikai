import { describe, expect, it } from "vitest";
import {
  isAllowedMinutesHost,
  parseMinutesName,
  parseUrlList,
} from "./parse-minutes-url";

describe("parseMinutesName", () => {
  it("令和のファイル名から、名前と日付を作る", () => {
    expect(
      parseMinutesName(
        "https://www.town.nakayama.yamagata.jp/material/files/group/17/3kaigirokuR7_6_11.pdf"
      )
    ).toEqual({ title: "会議録 令和7年6月11日", meetingDate: "2025-06-11" });
  });

  it("平成・昭和も読む", () => {
    expect(parseMinutesName("https://x.jp/kaigirokuH30_12_5.pdf")).toEqual({
      title: "会議録 平成30年12月5日",
      meetingDate: "2018-12-05",
    });
    expect(parseMinutesName("https://x.jp/S63_3_1.pdf").meetingDate).toBe(
      "1988-03-01"
    );
  });

  it("存在しない日付は、ファイル名をそのまま名前にする", () => {
    expect(parseMinutesName("https://x.jp/kaigirokuR7_2_30.pdf")).toEqual({
      title: "kaigirokuR7_2_30",
      meetingDate: null,
    });
  });

  it("読み取れないときも、ファイル名を名前にする", () => {
    expect(parseMinutesName("https://x.jp/a/b/giji.pdf")).toEqual({
      title: "giji",
      meetingDate: null,
    });
  });
});

describe("isAllowedMinutesHost", () => {
  it("町の公式サイトだけ許す", () => {
    expect(isAllowedMinutesHost("www.town.nakayama.yamagata.jp")).toBe(true);
    expect(isAllowedMinutesHost("evil.example.com")).toBe(false);
    expect(isAllowedMinutesHost("www.town.nakayama.yamagata.jp.evil.com")).toBe(
      false
    );
  });
});

describe("parseUrlList", () => {
  const ok = "https://www.town.nakayama.yamagata.jp/a.pdf";

  it("1行に1つのアドレスを読み、空行と重複を除く", () => {
    expect(parseUrlList(`${ok}\n\n${ok}\n`).urls).toEqual([ok]);
  });

  it("町の公式サイト以外・httpsでないもの・形が違うものは、エラー", () => {
    const { urls, errors } = parseUrlList(
      `${ok}\nhttps://example.com/a.pdf\nhttp://www.town.nakayama.yamagata.jp/a.pdf\nこれは違う`
    );
    expect(urls).toEqual([ok]);
    expect(errors.map((e) => e.line)).toEqual([2, 3, 4]);
  });
});
