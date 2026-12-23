"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { MoveDirection } from "@/lib/utils/move-item";
import { moveBillAction } from "../../../server/actions/move-bill";

interface OrderButtonsProps {
  billId: string;
  isFirst: boolean;
  isLast: boolean;
}

/** 議案一覧で、表示順を1つ上／下へ動かす矢印ボタン */
export function OrderButtons({ billId, isFirst, isLast }: OrderButtonsProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const move = async (direction: MoveDirection) => {
    setIsSubmitting(true);
    try {
      await moveBillAction(billId, direction);
    } catch {
      toast.error("並び順の変更に失敗しました");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex items-center gap-1">
      <Button
        variant="outline"
        size="sm"
        className="h-8 w-8 p-0"
        title="1つ上へ"
        aria-label="1つ上へ"
        disabled={isSubmitting || isFirst}
        onClick={() => move("up")}
      >
        <ArrowUp className="h-4 w-4" />
      </Button>
      <Button
        variant="outline"
        size="sm"
        className="h-8 w-8 p-0"
        title="1つ下へ"
        aria-label="1つ下へ"
        disabled={isSubmitting || isLast}
        onClick={() => move("down")}
      >
        <ArrowDown className="h-4 w-4" />
      </Button>
    </div>
  );
}
