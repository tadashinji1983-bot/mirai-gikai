import type { Metadata } from "next";
import { ImageCheckPage } from "@/features/image-check/server/components/image-check-page";

export const metadata: Metadata = {
  title: "画像の確認（一時）",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <ImageCheckPage />;
}
