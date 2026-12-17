"use client";

import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

type VisitorGuideToggleProps = {
  /** 開会中かどうか。小さな表示の文言と色を切り替える。 */
  isOpen: boolean;
  /** 傍聴案内の本文。なければ、押せない表示だけにする。 */
  guide: string | null;
};

/**
 * 「議会開会中／閉会中」の小さな表示。押すと傍聴案内が開く。
 * 傍聴案内がない会期では、開閉せず表示だけを出す。
 */
export function VisitorGuideToggle({ isOpen, guide }: VisitorGuideToggleProps) {
  const [expanded, setExpanded] = useState(false);
  const label = isOpen ? "議会開会中" : "議会閉会中";
  const dot = isOpen ? "bg-mirai-brand-teal" : "bg-mirai-border-light";

  if (!guide) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-mirai-text-secondary">
        <span className={`h-1.5 w-1.5 rounded-full ${dot}`} aria-hidden />
        {label}
      </span>
    );
  }

  return (
    <Collapsible open={expanded} onOpenChange={setExpanded}>
      <CollapsibleTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="h-7 gap-1.5 rounded-full px-3 text-xs font-bold"
        >
          <span className={`h-1.5 w-1.5 rounded-full ${dot}`} aria-hidden />
          {label}・傍聴のご案内
          <ChevronDown
            className={`h-3.5 w-3.5 transition-transform ${
              expanded ? "rotate-180" : ""
            }`}
            aria-hidden
          />
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <p className="mt-2 whitespace-pre-line rounded-lg bg-white/80 px-3 py-2.5 text-[13px] leading-relaxed text-mirai-text">
          {guide}
        </p>
      </CollapsibleContent>
    </Collapsible>
  );
}
