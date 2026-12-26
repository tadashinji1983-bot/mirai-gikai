import { getDifficultyLevel } from "@/features/bill-difficulty/server/loaders/get-difficulty-level";
import { getSiteSettings } from "@/features/site-settings/server/loaders/get-site-settings";
import { HeaderClient } from "./header-client";

export async function Header() {
  const [difficultyLevel, { site_name: siteName }] = await Promise.all([
    getDifficultyLevel(),
    getSiteSettings(),
  ]);
  return <HeaderClient difficultyLevel={difficultyLevel} siteName={siteName} />;
}
