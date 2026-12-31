import { describe, expect, it } from "vitest";
import { SourceCodePromptProvider } from "./source-code-prompt-provider";

describe("SourceCodePromptProvider", () => {
  const provider = new SourceCodePromptProvider();

  it("top-chat-system プロンプトを変数付きで返す", async () => {
    const result = await provider.getPrompt("top-chat-system", {
      billSummary: '[{"id":"1","name":"テスト法案"}]',
    });

    expect(result.content).toContain("議会だよりのみらい＠中山町");
    expect(result.content).toContain('[{"id":"1","name":"テスト法案"}]');
  });

  it("bill-chat-system-normal プロンプトを変数付きで返す", async () => {
    const result = await provider.getPrompt("bill-chat-system-normal", {
      billName: "テスト法案",
      billTitle: "テスト法案のタイトル",
      billSummary: "テスト法案の要約",
      billContent: "テスト法案の詳細内容",
    });

    expect(result.content).toContain("議会だよりのみらい＠中山町");
    expect(result.content).toContain("テスト法案");
    expect(result.content).toContain("テスト法案のタイトル");
    expect(result.content).toContain("テスト法案の要約");
    expect(result.content).toContain("テスト法案の詳細内容");
    expect(result.content).toContain("回答の難易度：ふつう");
  });

  it("metadata にソースコード情報を含む", async () => {
    const result = await provider.getPrompt("top-chat-system", {
      billSummary: "test",
    });

    const metadata = JSON.parse(result.metadata);
    expect(metadata.source).toBe("source-code");
    expect(metadata.name).toBe("top-chat-system");
  });

  it("存在しないプロンプト名でエラーをスローする", async () => {
    await expect(provider.getPrompt("nonexistent-prompt")).rejects.toThrow(
      'Source code prompt not found: "nonexistent-prompt"'
    );
  });

  it("billSummary が未指定の場合にエラーをスローする", async () => {
    await expect(provider.getPrompt("top-chat-system")).rejects.toThrow(
      'Missing required variable "billSummary"'
    );
  });

  it("bill-chat-system-normal の必須変数が未指定の場合にエラーをスローする", async () => {
    await expect(
      provider.getPrompt("bill-chat-system-normal", {})
    ).rejects.toThrow(
      'Missing required variables for prompt "bill-chat-system-normal"'
    );
  });

  it("bill-chat-system-normal は空文字列の変数を許容する", async () => {
    const result = await provider.getPrompt("bill-chat-system-normal", {
      billName: "",
      billTitle: "",
      billSummary: "",
      billContent: "",
    });

    expect(result.content).toContain("議会だよりのみらい＠中山町");
  });

  it("bill-chat-system-hard プロンプトを変数付きで返す", async () => {
    const result = await provider.getPrompt("bill-chat-system-hard", {
      billName: "テスト法案",
      billTitle: "テスト法案のタイトル",
      billSummary: "テスト法案の要約",
      billContent: "テスト法案の詳細内容",
    });

    expect(result.content).toContain("議会だよりのみらい＠中山町");
    expect(result.content).toContain("テスト法案");
    expect(result.content).toContain("テスト法案のタイトル");
    expect(result.content).toContain("テスト法案の要約");
    expect(result.content).toContain("テスト法案の詳細内容");
    expect(result.content).toContain("回答の難易度：難しい");
  });

  it("bill-chat-system-hard の必須変数が未指定の場合にエラーをスローする", async () => {
    await expect(
      provider.getPrompt("bill-chat-system-hard", {})
    ).rejects.toThrow(
      'Missing required variables for prompt "bill-chat-system-hard"'
    );
  });

  it("bill-chat-system-hard は空文字列の変数を許容する", async () => {
    const result = await provider.getPrompt("bill-chat-system-hard", {
      billName: "",
      billTitle: "",
      billSummary: "",
      billContent: "",
    });

    expect(result.content).toContain("議会だよりのみらい＠中山町");
  });

  it("knowledgeSource を渡すと bill-chat-system-normal の出力に含まれる", async () => {
    const result = await provider.getPrompt("bill-chat-system-normal", {
      billName: "n",
      billTitle: "t",
      billSummary: "s",
      billContent: "c",
      knowledgeSource: "ナレッジ本文",
    });

    expect(result.content).toContain("ナレッジ本文");
    expect(result.content).toContain("<knowledge_source>");
  });

  it("knowledgeSource を渡さなければ bill-chat-system-normal にセクションが出ない", async () => {
    const result = await provider.getPrompt("bill-chat-system-normal", {
      billName: "n",
      billTitle: "t",
      billSummary: "s",
      billContent: "c",
    });

    expect(result.content).not.toContain("<knowledge_source>");
  });
});

describe("AI回答のルール（資料のみ・検索の許可）", () => {
  const provider = new SourceCodePromptProvider();
  const bill = {
    billName: "a",
    billTitle: "b",
    billSummary: "c",
    billContent: "d",
  };

  it("チームみらいの紹介文は含まず、別団体であることだけを伝える", async () => {
    const { content } = await provider.getPrompt(
      "bill-chat-system-normal",
      bill
    );
    expect(content).toContain(
      "政党チームみらいが運営しているものではありません"
    );
    expect(content).not.toContain("Team Mirai");
    expect(content).not.toContain("オープンソースの「みらい議会」");
  });

  it("サイト名の変数を渡すと、その名前で名乗る", async () => {
    const { content } = await provider.getPrompt("bill-chat-system-normal", {
      ...bill,
      siteName: "テスト用サイト名",
    });
    expect(content).toContain("「テスト用サイト名」");
    expect(content).not.toContain("議会だよりのみらい＠中山町");
  });

  it("使っていない機能（AIインタビュー）や国会の用語は、指示文に含めない", async () => {
    for (const name of [
      "top-chat-system",
      "bill-chat-system-normal",
      "bill-chat-system-hard",
    ]) {
      const { content } = await provider.getPrompt(name, {
        ...bill,
        billSummary: "[]",
      });
      expect(content).not.toContain("インタビュー");
      expect(content).not.toContain("法案");
      expect(content).not.toContain("みらい議会");
    }
  });

  it("資料にないことは「わかりません」と答える指示がある", async () => {
    const { content } = await provider.getPrompt("bill-chat-system-hard", bill);
    expect(content).toContain(
      "わかりません。議会だよりや町の公式サイトで確認してください"
    );
  });

  it("検索を許可していないときは、検索を使わない説明になる", async () => {
    const { content } = await provider.getPrompt("top-chat-system", {
      billSummary: "[]",
      webSearchRules: "off",
    });
    expect(content).toContain("Web検索は使えません");
    expect(content).not.toContain("運営者が許可した");
  });

  it("検索を許可しているときは、許可されたサイトだけを検索する説明になる", async () => {
    const { content } = await provider.getPrompt("bill-chat-system-normal", {
      ...bill,
      webSearchRules: "on",
    });
    expect(content).toContain("運営者が許可した");
    expect(content).not.toContain("Web検索は使えません");
  });
});
