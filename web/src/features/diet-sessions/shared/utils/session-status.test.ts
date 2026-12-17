import { describe, expect, it } from "vitest";
import { isSessionOpen } from "./session-status";

const session = { start_date: "2026-09-03", end_date: "2026-09-11" };
const day = (y: number, m: number, d: number) => new Date(y, m - 1, d, 15, 30);

describe("isSessionOpen", () => {
  it("開始日・終了日の当日は開会中", () => {
    expect(isSessionOpen(session, day(2026, 9, 3))).toBe(true);
    expect(isSessionOpen(session, day(2026, 9, 11))).toBe(true);
  });

  it("期間の途中は開会中", () => {
    expect(isSessionOpen(session, day(2026, 9, 7))).toBe(true);
  });

  it("開始前・終了後は閉会中", () => {
    expect(isSessionOpen(session, day(2026, 9, 2))).toBe(false);
    expect(isSessionOpen(session, day(2026, 9, 12))).toBe(false);
  });

  it("1日だけの会期も判定できる", () => {
    const oneDay = { start_date: "2026-08-04", end_date: "2026-08-04" };
    expect(isSessionOpen(oneDay, day(2026, 8, 4))).toBe(true);
    expect(isSessionOpen(oneDay, day(2026, 8, 5))).toBe(false);
  });

  it("日付が読めないときは閉会中として扱う", () => {
    expect(
      isSessionOpen({ start_date: "", end_date: "" }, day(2026, 9, 7))
    ).toBe(false);
  });
});
