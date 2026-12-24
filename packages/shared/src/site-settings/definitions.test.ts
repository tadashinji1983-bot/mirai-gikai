import { describe, expect, it } from "vitest";
import {
  DEFAULT_SITE_SETTINGS,
  resolveSiteSettings,
  SITE_SETTING_DEFINITIONS,
  SITE_SETTING_KEYS,
  validateSiteSettingValue,
} from "./definitions";

describe("SITE_SETTING_DEFINITIONS", () => {
  it("すべてのキーに定義があり、重複しない", () => {
    const keys = SITE_SETTING_DEFINITIONS.map((d) => d.key);
    expect(new Set(keys).size).toBe(keys.length);
    expect([...keys].sort()).toEqual([...SITE_SETTING_KEYS].sort());
  });

  it("既定値は自分の検証を通る", () => {
    for (const def of SITE_SETTING_DEFINITIONS) {
      expect(validateSiteSettingValue(def.key, def.defaultValue)).toBeNull();
    }
  });
});

describe("resolveSiteSettings", () => {
  it("行が無ければ既定値", () => {
    expect(resolveSiteSettings([])).toEqual(DEFAULT_SITE_SETTINGS);
  });

  it("保存した値で既定値を上書きする", () => {
    const s = resolveSiteSettings([{ key: "site_name", value: "テスト町" }]);
    expect(s.site_name).toBe("テスト町");
    expect(s.site_description).toBe(DEFAULT_SITE_SETTINGS.site_description);
  });

  it("空にできる項目の空文字は、空のまま（リンクを隠す）", () => {
    expect(resolveSiteSettings([{ key: "dayori_url", value: "" }]).dayori_url).toBe(
      ""
    );
  });

  it("空にできない項目の空文字は、既定値に戻す", () => {
    expect(resolveSiteSettings([{ key: "site_name", value: "" }]).site_name).toBe(
      DEFAULT_SITE_SETTINGS.site_name
    );
  });

  it("未知のキーは無視する", () => {
    expect(resolveSiteSettings([{ key: "nope", value: "x" }])).toEqual(
      DEFAULT_SITE_SETTINGS
    );
  });

  it("渡した既定値（環境変数など）を土台にできる", () => {
    const base = { ...DEFAULT_SITE_SETTINGS, operator_name: "環境変数の名前" };
    expect(resolveSiteSettings([], base).operator_name).toBe("環境変数の名前");
    expect(
      resolveSiteSettings([{ key: "operator_name", value: "保存した名前" }], base)
        .operator_name
    ).toBe("保存した名前");
  });
});

describe("validateSiteSettingValue", () => {
  it("空にできない項目の空はエラー", () => {
    expect(validateSiteSettingValue("site_name", "  ")).toContain("空にできません");
  });

  it("空にできる項目の空はOK", () => {
    expect(validateSiteSettingValue("dayori_url", "")).toBeNull();
  });

  it("文字数の上限を超えるとエラー", () => {
    expect(validateSiteSettingValue("site_name", "あ".repeat(51))).toContain("50文字");
  });

  it("URL項目は https:// か mailto: のみ", () => {
    expect(validateSiteSettingValue("report_url", "https://forms.example.com/x")).toBeNull();
    expect(validateSiteSettingValue("report_url", "mailto:a@example.com")).toBeNull();
    expect(validateSiteSettingValue("report_url", "javascript:alert(1)")).not.toBeNull();
    expect(validateSiteSettingValue("report_url", "http://example.com")).not.toBeNull();
    expect(validateSiteSettingValue("dayori_url", "example.com")).not.toBeNull();
  });
});
