"use client";

import { useState } from "react";
import { toast } from "sonner";
import { updateIsReviewCompletedAction } from "../../../server/actions/update-is-review-completed";

interface ReviewCheckboxProps {
  billId: string;
  isReviewCompleted: boolean;
}

/** 議案一覧で「内容を確認しました」をその場でオン・オフするチェックボックス */
export function ReviewCheckbox({
  billId,
  isReviewCompleted,
}: ReviewCheckboxProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = async (checked: boolean) => {
    setIsSubmitting(true);
    try {
      await updateIsReviewCompletedAction(billId, checked);
    } catch {
      toast.error("確認済みの更新に失敗しました");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <input
      type="checkbox"
      className="h-5 w-5 cursor-pointer"
      checked={isReviewCompleted}
      disabled={isSubmitting}
      onChange={(e) => handleChange(e.target.checked)}
      aria-label="内容を確認しました"
      title={
        isReviewCompleted
          ? "確認済み（外すと、公開サイトに「確認中」と出ます）"
          : "内容を確認したらチェック"
      }
    />
  );
}
