"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { deleteMinutes } from "../../server/actions/delete-minutes";

export function DeleteMinutesButton({
  id,
  title,
}: {
  id: string;
  title: string;
}) {
  const [isDeleting, setIsDeleting] = useState(false);

  const handleClick = async () => {
    if (!window.confirm(`「${title}」を消しますか？（AIが使えなくなります）`)) {
      return;
    }
    setIsDeleting(true);
    try {
      const result = await deleteMinutes(id);
      if ("error" in result && result.error) toast.error(result.error);
      else toast.success("消しました");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={handleClick}
      disabled={isDeleting}
    >
      {isDeleting ? "消しています..." : "消す"}
    </Button>
  );
}
