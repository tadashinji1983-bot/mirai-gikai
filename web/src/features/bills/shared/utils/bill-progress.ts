import type { BillStatusEnum, HouseEnum } from "../types";

// ステップ番号マッピング（町議会版: 委員会・全員協議会 → 議案提出 → 本会議採決）
const STATUS_TO_STEP: Record<BillStatusEnum, number> = {
  preparing: 0,
  in_originating_house: 1, // 委員会・全員協議会で審査中
  introduced: 2, // 議案提出済み
  in_receiving_house: 2, // 提出後、本会議で審議中（採決前）
  enacted: 3,
  rejected: 3,
} as const;

// プログレス比率（3ステップ: 各ステップの中心 1/6・1/2、採決済みで端まで）
const PROGRESS_RATIOS = [0, 1 / 6, 1 / 2, 1] as const;

/**
 * ステータスとステータスノートからメッセージを生成する
 */
export function getStatusMessage(
  status: BillStatusEnum,
  statusNote: string | null | undefined
): string {
  if (status === "preparing") return "議案提出前";
  return statusNote || "";
}

/**
 * ステップ番号と現在のステップからステップの状態を判定する
 */
export function getStepState(
  stepNumber: number,
  currentStep: number,
  isPreparing: boolean
): "active" | "inactive" {
  if (isPreparing) return "inactive";
  return stepNumber <= currentStep ? "active" : "inactive";
}

/**
 * ステップ順序を返す。
 * 町議会版は一院制のため、提出院によって順序を入れ替えない。
 */
export function getOrderedSteps(
  _originatingHouse: HouseEnum,
  baseSteps: readonly { readonly label: string }[]
): { label: string }[] {
  return baseSteps.map((s) => ({ label: s.label }));
}

/**
 * 現在のステップからプログレスバーの幅(%)を計算する
 */
export function calculateProgressWidth(currentStep: number): number {
  const ratio = PROGRESS_RATIOS[currentStep] ?? 0;
  return ratio * 100;
}

/**
 * ステータスからステップ番号を取得する
 */
export function getCurrentStep(status: BillStatusEnum): number {
  return STATUS_TO_STEP[status] ?? 0;
}
