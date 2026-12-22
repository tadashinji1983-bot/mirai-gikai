import { notFound } from "next/navigation";

/**
 * この地域版では、開発者向けページ（オープンデータAPI・インタビューデータ利用規約）を公開しない。
 * ルートは、他の機能からの参照のために残し、表示は「見つかりません」にする。
 */
export default function InterviewDataTermsPage() {
  notFound();
}
