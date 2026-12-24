import { getBillShareData } from "@/features/bills/client/utils/share";
import type { BillWithContent } from "@/features/bills/shared/types";
import { getSiteSettings } from "@/features/site-settings/server/loaders/get-site-settings";
import { BillShareButtonsClient } from "../../../client/components/share/bill-share-buttons-client";

interface BillShareButtonsProps {
  bill: BillWithContent;
  className?: string;
}

export async function BillShareButtons({
  bill,
  className,
}: BillShareButtonsProps) {
  const [{ shareUrl, shareMessage, thumbnailUrl }, { report_url: reportUrl }] =
    await Promise.all([getBillShareData(bill), getSiteSettings()]);

  return (
    <div className={`flex flex-col gap-3 ${className || ""}`}>
      <BillShareButtonsClient
        shareMessage={shareMessage}
        shareUrl={shareUrl}
        thumbnailUrl={thumbnailUrl}
        reportUrl={reportUrl}
      />
    </div>
  );
}
