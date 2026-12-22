import type { Route } from "next";
import { redirect } from "next/navigation";
import { loadDietSessions } from "@/features/diet-sessions/server/loaders/load-diet-sessions";
import { routes } from "@/lib/routes";

/**
 * 記事管理の入口。表示中の会期（なければ、いちばん新しい会期）の記事管理へ移動する。
 */
export default async function ArticlesIndexPage() {
  const sessions = await loadDietSessions();
  const target = sessions.find((s) => s.is_active) ?? sessions[0];

  if (!target) {
    return (
      <div className="container mx-auto py-8">
        <h1 className="mb-4 text-2xl font-bold">記事管理</h1>
        <p className="text-gray-500">
          会期がありません。先に「会期管理」で会期を追加してください。
        </p>
      </div>
    );
  }

  redirect(routes.articlesOfSession(target.id) as Route);
}
