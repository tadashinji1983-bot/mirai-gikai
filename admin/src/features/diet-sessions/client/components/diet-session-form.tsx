"use client";

import type { FormEvent } from "react";
import { useId, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createDietSession } from "../../server/actions/create-diet-session";

export function DietSessionForm() {
  const nameId = useId();
  const slugId = useId();
  const shugiinUrlId = useId();
  const sourceLabelId = useId();
  const sourcePublishedOnId = useId();
  const visitorGuideId = useId();
  const startDateId = useId();
  const endDateId = useId();

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [shugiinUrl, setShugiinUrl] = useState("");
  const [sourceLabel, setSourceLabel] = useState("");
  const [sourcePublishedOn, setSourcePublishedOn] = useState("");
  const [visitorGuide, setVisitorGuide] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      toast.error("会議名を入力してください");
      return;
    }

    if (!startDate) {
      toast.error("開始日を入力してください");
      return;
    }

    if (!endDate) {
      toast.error("終了日を入力してください");
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await createDietSession({
        name,
        slug: slug || null,
        shugiin_url: shugiinUrl || null,
        source_label: sourceLabel || null,
        source_published_on: sourcePublishedOn || null,
        visitor_guide: visitorGuide || null,
        start_date: startDate,
        end_date: endDate,
      });

      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success("会期を作成しました");
        setName("");
        setSlug("");
        setShugiinUrl("");
        setSourceLabel("");
        setSourcePublishedOn("");
        setVisitorGuide("");
        setStartDate("");
        setEndDate("");
      }
    } catch (error) {
      console.error("Create diet session error:", error);
      toast.error("会期の作成に失敗しました");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-2">
          <Label htmlFor={nameId}>会議名</Label>
          <Input
            id={nameId}
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="例: 令和8年 9月定例会"
            disabled={isSubmitting}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor={slugId}>スラッグ（URL用）</Label>
          <Input
            id={slugId}
            type="text"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="例: 219-rinji"
            disabled={isSubmitting}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor={startDateId}>開始日</Label>
          <Input
            id={startDateId}
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            disabled={isSubmitting}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor={endDateId}>終了日</Label>
          <Input
            id={endDateId}
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            disabled={isSubmitting}
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor={shugiinUrlId}>出典URL（議会だより等）</Label>
        <Input
          id={shugiinUrlId}
          type="url"
          value={shugiinUrl}
          onChange={(e) => setShugiinUrl(e.target.value)}
          placeholder="https://（町公式サイトの議会だよりPDFなど）"
          disabled={isSubmitting}
        />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor={sourceLabelId}>出典の名前（号数）</Label>
          <Input
            id={sourceLabelId}
            type="text"
            value={sourceLabel}
            onChange={(e) => setSourceLabel(e.target.value)}
            placeholder="例: なかやま議会だより No.39"
            disabled={isSubmitting}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor={sourcePublishedOnId}>出典の発行日</Label>
          <Input
            id={sourcePublishedOnId}
            type="date"
            value={sourcePublishedOn}
            onChange={(e) => setSourcePublishedOn(e.target.value)}
            disabled={isSubmitting}
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor={visitorGuideId}>
          傍聴案内（トップの「議会開会中」を押すと表示）
        </Label>
        <Textarea
          id={visitorGuideId}
          value={visitorGuide}
          onChange={(e) => setVisitorGuide(e.target.value)}
          placeholder={
            "例:\n次回の定例会は12月4日（金）〜8日（火）の予定です。\nお気軽にお越しください。\nお問い合わせ: 中山町議会事務局 TEL 023-662-4370"
          }
          rows={4}
          disabled={isSubmitting}
        />
      </div>
      <div className="flex justify-end">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "追加中..." : "追加"}
        </Button>
      </div>
    </form>
  );
}
