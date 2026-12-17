import { describe, expect, it } from "vitest";
import { formatSessionSourceNote } from "./session-source-note";

describe("formatSessionSourceNote", () => {
  it("名前と発行日があれば、両方を含める", () => {
    expect(
      formatSessionSourceNote({
        source_label: "なかやま議会だより No.39",
        source_published_on: "2026-11-01",
      })
    ).toBe("なかやま議会だより No.39（2026.11.1 発行）をもとに掲載しています");
  });

  it("発行日がなければ、名前だけ", () => {
    expect(
      formatSessionSourceNote({
        source_label: "なかやま議会だより No.39",
        source_published_on: null,
      })
    ).toBe("なかやま議会だより No.39をもとに掲載しています");
  });

  it("名前が空・空白・null なら null", () => {
    expect(
      formatSessionSourceNote({
        source_label: null,
        source_published_on: "2026-11-01",
      })
    ).toBeNull();
    expect(
      formatSessionSourceNote({ source_label: "  ", source_published_on: null })
    ).toBeNull();
  });
});
