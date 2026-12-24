import { unstable_cache } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache-tags";
import type { DietSession } from "../../shared/types";
import { findDietSessionById } from "../repositories/diet-session-repository";

/**
 * IDで国会会期を取得
 */
export async function getDietSessionById(
  id: string
): Promise<DietSession | null> {
  return _getCachedDietSessionById(id);
}

const _getCachedDietSessionById = unstable_cache(
  async (id: string): Promise<DietSession | null> => {
    return findDietSessionById(id);
  },
  ["diet-session-by-id"],
  {
    revalidate: 3600, // 1時間
    tags: [CACHE_TAGS.DIET_SESSIONS],
  }
);
