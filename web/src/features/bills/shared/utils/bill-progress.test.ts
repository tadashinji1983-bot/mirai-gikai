import { describe, expect, test } from "vitest";
import {
  calculateProgressWidth,
  getCurrentStep,
  getOrderedSteps,
  getStatusMessage,
  getStepState,
} from "./bill-progress";

const BASE_STEPS = [
  { label: "委員会・\n全員協議会" },
  { label: "議案\n提出" },
  { label: "本会議\n採決" },
] as const;

describe("getStatusMessage", () => {
  test("preparing の場合は '議案提出前' を返す", () => {
    expect(getStatusMessage("preparing", null)).toBe("議案提出前");
  });

  test("preparing の場合は statusNote があっても '議案提出前' を返す", () => {
    expect(getStatusMessage("preparing", "審議中メモ")).toBe("議案提出前");
  });

  test("preparing 以外で statusNote がある場合はそれを返す", () => {
    expect(getStatusMessage("introduced", "全員協議会で審査中")).toBe(
      "全員協議会で審査中"
    );
  });

  test("preparing 以外で statusNote が null の場合は空文字を返す", () => {
    expect(getStatusMessage("enacted", null)).toBe("");
  });

  test("preparing 以外で statusNote が undefined の場合は空文字を返す", () => {
    expect(getStatusMessage("rejected", undefined)).toBe("");
  });
});

describe("getStepState", () => {
  test("isPreparing が true の場合は常に inactive", () => {
    expect(getStepState(1, 0, true)).toBe("inactive");
    expect(getStepState(2, 2, true)).toBe("inactive");
    expect(getStepState(4, 4, true)).toBe("inactive");
  });

  test("stepNumber が currentStep 以下の場合は active", () => {
    expect(getStepState(1, 2, false)).toBe("active");
    expect(getStepState(2, 2, false)).toBe("active");
    expect(getStepState(1, 4, false)).toBe("active");
  });

  test("stepNumber が currentStep より大きい場合は inactive", () => {
    expect(getStepState(3, 2, false)).toBe("inactive");
    expect(getStepState(4, 1, false)).toBe("inactive");
  });
});

describe("getOrderedSteps", () => {
  // 町議会版: 一院制のため、提出院によって順序を入れ替えない
  test.each([
    "HR",
    "HC",
  ] as const)("提出院 %s でもステップ順序はそのまま", (house) => {
    const result = getOrderedSteps(house, BASE_STEPS);
    expect(result.map((s) => s.label)).toEqual([
      "委員会・\n全員協議会",
      "議案\n提出",
      "本会議\n採決",
    ]);
  });

  test("元の配列を変更しない", () => {
    const original = [...BASE_STEPS.map((s) => ({ ...s }))];
    getOrderedSteps("HC", BASE_STEPS);
    expect(BASE_STEPS[1].label).toBe(original[1].label);
    expect(BASE_STEPS[2].label).toBe(original[2].label);
  });
});

describe("calculateProgressWidth", () => {
  test("ステップ0は0%", () => {
    expect(calculateProgressWidth(0)).toBe(0);
  });

  test("ステップ1は1/6", () => {
    expect(calculateProgressWidth(1)).toBeCloseTo(100 / 6);
  });

  test("ステップ2は50%", () => {
    expect(calculateProgressWidth(2)).toBe(50);
  });

  test("ステップ3（採決済み）は100%", () => {
    expect(calculateProgressWidth(3)).toBe(100);
  });

  test("範囲外のステップは0%", () => {
    expect(calculateProgressWidth(4)).toBe(0);
    expect(calculateProgressWidth(-1)).toBe(0);
  });
});

describe("getCurrentStep", () => {
  test.each([
    ["preparing", 0],
    ["in_originating_house", 1],
    ["introduced", 2],
    ["in_receiving_house", 2],
    ["enacted", 3],
    ["rejected", 3],
  ] as const)("%s は %i", (status, step) => {
    expect(getCurrentStep(status)).toBe(step);
  });
});
