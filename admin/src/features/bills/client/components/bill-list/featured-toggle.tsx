"use client";

import { Loader2, Star } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { updateIsFeaturedAction } from "../../../server/actions/update-is-featured";

interface FeaturedToggleProps {
  billId: string;
  isFeatured: boolean;
}

/** 議案一覧で「注目の議案」をオン・オフする星ボタン。公開状態の隣に置く。 */
export function FeaturedToggle({ billId, isFeatured }: FeaturedToggleProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleClick = async () => {
    setIsSubmitting(true);
    try {
      await updateIsFeaturedAction(billId, !isFeatured);
    } catch {
      toast.error("注目の更新に失敗しました");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={handleClick}
      disabled={isSubmitting}
      aria-pressed={isFeatured}
      title={
        isFeatured
          ? "注目の議案（押すと解除）"
          : "注目の議案にする（トップに表示）"
      }
      className={`inline-flex items-center gap-1 rounded-full border-2 px-3 py-1 text-sm font-medium ${
        isFeatured
          ? "border-yellow-300 bg-yellow-100 text-yellow-800 hover:bg-yellow-200"
          : "border-gray-200 bg-white text-gray-500 hover:bg-gray-100"
      }`}
    >
      {isSubmitting ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <Star
          className={`h-4 w-4 ${isFeatured ? "fill-yellow-400 text-yellow-500" : ""}`}
        />
      )}
      注目
    </Button>
  );
}
