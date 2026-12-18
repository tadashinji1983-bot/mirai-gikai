import type { SessionArticle } from "../../shared/types";
import { findArticlesByDietSessionId } from "../repositories/session-article-repository";

export async function loadSessionArticles(
  dietSessionId: string
): Promise<SessionArticle[]> {
  return findArticlesByDietSessionId(dietSessionId);
}
