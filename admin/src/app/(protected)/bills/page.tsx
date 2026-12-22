import { BillList } from "@/features/bills/server/components/bill-list/bill-list";
import { parseBillSortParams } from "@/features/bills/shared/utils/parse-bill-sort-params";
import { SessionSwitcher } from "@/features/diet-sessions/server/components/session-switcher";
import { loadDietSessions } from "@/features/diet-sessions/server/loaders/load-diet-sessions";
import {
  ALL_SESSIONS,
  resolveSessionFilter,
} from "@/features/diet-sessions/shared/utils/resolve-session-filter";
import { routes } from "@/lib/routes";

interface BillsPageProps {
  searchParams: Promise<{
    sort?: string;
    order?: string;
    session?: string;
  }>;
}

export default async function BillsPage({ searchParams }: BillsPageProps) {
  const { sort, order, session } = await searchParams;
  const sortConfig = parseBillSortParams(sort, order);
  const sessions = await loadDietSessions();
  const selectedId = resolveSessionFilter(session, sessions);

  return (
    <div>
      <SessionSwitcher
        sessions={sessions}
        selectedId={selectedId}
        showAll
        hrefFor={(id) => {
          const params = new URLSearchParams({ session: id ?? ALL_SESSIONS });
          if (sort) params.set("sort", sort);
          if (order) params.set("order", order);
          return `${routes.bills()}?${params.toString()}`;
        }}
      />
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">議案管理</h1>
        <p className="text-gray-600 mt-1">議案の一覧を確認・管理できます</p>
      </div>

      <BillList sortConfig={sortConfig} dietSessionId={selectedId} />
    </div>
  );
}
