import type { Route } from "next";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { formatSessionLabel } from "../../shared/utils/format-session-label";

type SessionSwitcherProps = {
  sessions: { id: string; name: string; source_label?: string | null }[];
  /** 選択中の会期のID。null は「すべての会期」 */
  selectedId: string | null;
  /** 会期のIDから、切り替え先のリンクを作る。null は「すべて」用 */
  hrefFor: (sessionId: string | null) => string;
  /** 「すべて」ボタンを出すか */
  showAll?: boolean;
};

/** 管理画面の上部に置く、会期の切り替えボタン（議案管理・記事管理で共通） */
export function SessionSwitcher({
  sessions,
  selectedId,
  hrefFor,
  showAll = false,
}: SessionSwitcherProps) {
  if (sessions.length <= 1 && !showAll) return null;

  const pill = (selected: boolean) =>
    cn(
      "rounded-full border px-3 py-1 text-sm",
      selected
        ? "border-blue-600 bg-blue-50 font-semibold text-blue-600"
        : "text-gray-600 hover:bg-gray-50"
    );

  return (
    <nav className="mb-6 flex flex-wrap gap-2" aria-label="会期の切り替え">
      {showAll && (
        <Link
          href={hrefFor(null) as Route}
          className={pill(selectedId === null)}
        >
          すべて
        </Link>
      )}
      {sessions.map((s) => (
        <Link
          key={s.id}
          href={hrefFor(s.id) as Route}
          className={pill(s.id === selectedId)}
        >
          {formatSessionLabel(s)}
        </Link>
      ))}
    </nav>
  );
}
