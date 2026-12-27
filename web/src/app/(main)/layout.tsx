import { GoogleAnalytics } from "@next/third-parties/google";
import { SpeedInsights } from "@vercel/speed-insights/next";
import type { ReactNode } from "react";
import { Header } from "@/components/header";
import { AuthGate } from "@/components/layouts/auth-gate";
import { Footer } from "@/components/layouts/footer/footer";
import { MainLayout } from "@/components/layouts/main-layout";
import { getSiteSettings } from "@/features/site-settings/server/loaders/get-site-settings";
import { env } from "@/lib/env";
import { RubyfulInitializer } from "@/lib/rubyful";
import { RubyDictionaryApplier } from "@/lib/rubyful/ruby-dictionary-applier";

export default async function MainGroupLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const settings = await getSiteSettings();
  return (
    <>
      <SpeedInsights />
      {env.analytics.gaTrackingId && (
        <GoogleAnalytics gaId={env.analytics.gaTrackingId} />
      )}
      <RubyfulInitializer />
      <RubyDictionaryApplier dictionaryText={settings.ruby_dictionary ?? ""} />
      <AuthGate />

      <MainLayout>
        <Header />
        <main className="min-h-dvh md:min-h-[calc(100dvh-96px)] bg-mirai-surface">
          {children}
        </main>
        <Footer siteName={settings.site_name} />
      </MainLayout>
    </>
  );
}
