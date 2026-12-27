// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { EXTERNAL_LINKS } from "@/config/external-links";
import { BILLS_FEED_PATH } from "@/features/bills/shared/utils/bill-rss-feed";
import { routes } from "@/lib/routes";
import { Footer } from "./footer";

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
}));

describe("Footer", () => {
  it("RSS へのリンクをフィードの URL で表示する", () => {
    render(<Footer siteName="テスト名" />);

    const rss = screen.getByRole("link", { name: "RSS" });
    expect(rss).toHaveAttribute("href", BILLS_FEED_PATH);
    expect(rss).not.toHaveAttribute("target");
  });

  it("規約ページなどのリンクも表示する", () => {
    render(<Footer siteName="テスト名" />);

    expect(screen.getByRole("link", { name: "利用規約" })).toHaveAttribute(
      "href",
      routes.terms()
    );
  });

  it("サイト名を、ロゴのリンクと出典の行に表示する", () => {
    render(<Footer siteName="テスト名" />);

    expect(
      screen.getByRole("link", { name: "テスト名 トップページ" })
    ).toBeInTheDocument();
    expect(screen.getByText(/テスト名（team-mirai\/mirai-gikai/)).toBeVisible();
  });

  it("免責文言と、このフォーク自身のソースコードへのリンクを表示する", () => {
    render(<Footer siteName="テスト名" />);

    expect(
      screen.getByText("これは政党チームみらいが運営しているものではありません")
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "ソースコード" })).toHaveAttribute(
      "href",
      EXTERNAL_LINKS.GITHUB_REPO
    );
  });

  it("本家サービスへのリンクは表示しない", () => {
    render(<Footer siteName="テスト名" />);

    const hrefs = screen
      .getAllByRole("link")
      .map((link) => link.getAttribute("href"));
    expect(hrefs).not.toContain(EXTERNAL_LINKS.UPSTREAM_SERVICE);
  });
});
