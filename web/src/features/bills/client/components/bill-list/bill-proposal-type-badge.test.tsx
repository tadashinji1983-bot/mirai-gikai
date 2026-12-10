// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BillProposalTypeBadge } from "./bill-proposal-type-badge";

describe("BillProposalTypeBadge", () => {
  it("町長提出は「町長提出」をグリーンの枠で出す", () => {
    render(<BillProposalTypeBadge proposalType="cabinet" />);

    expect(screen.getByText("町長提出")).toHaveClass(
      "border-primary",
      "text-primary-accent"
    );
  });

  it("議員発議は「議員発議」をグレーの枠で出す", () => {
    render(<BillProposalTypeBadge proposalType="member" />);

    expect(screen.getByText("議員発議")).toHaveClass(
      "border-mirai-border",
      "text-mirai-text-note"
    );
  });

  it("種類が未設定なら何も表示しない", () => {
    const { container } = render(<BillProposalTypeBadge proposalType={null} />);

    expect(container).toBeEmptyDOMElement();
  });
});
