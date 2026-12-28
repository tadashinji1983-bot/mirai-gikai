"use client";

import { type FormEvent, useId, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { registerMinutes } from "../../server/actions/register-minutes";

export function MinutesUploadForm() {
  const idPrefix = useId();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    setIsSubmitting(true);
    try {
      const result = await registerMinutes(new FormData(form));
      if ("error" in result && result.error) {
        toast.error(result.error);
      } else if ("chunkCount" in result) {
        toast.success(`登録しました（${result.chunkCount}件の発言）`);
        form.reset();
      }
    } catch (error) {
      console.error("Register minutes error:", error);
      toast.error("登録に失敗しました");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor={`${idPrefix}-title`}>名前（出典に表示されます）</Label>
        <Input
          id={`${idPrefix}-title`}
          name="title"
          required
          maxLength={100}
          placeholder="例：令和7年第3回定例会会議録"
          disabled={isSubmitting}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor={`${idPrefix}-date`}>会議の日</Label>
        <Input
          id={`${idPrefix}-date`}
          name="meetingDate"
          type="date"
          disabled={isSubmitting}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor={`${idPrefix}-url`}>元のページのアドレス（任意）</Label>
        <Input
          id={`${idPrefix}-url`}
          name="sourceUrl"
          type="text"
          placeholder="https://www.town.nakayama.yamagata.jp/..."
          disabled={isSubmitting}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor={`${idPrefix}-file`}>会議録のPDF（4MBまで）</Label>
        <Input
          id={`${idPrefix}-file`}
          name="file"
          type="file"
          accept="application/pdf"
          required
          disabled={isSubmitting}
        />
      </div>
      <div className="flex justify-end">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "登録中（1分ほどかかります）..." : "登録する"}
        </Button>
      </div>
    </form>
  );
}
