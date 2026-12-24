import { describe, expect, it } from "vitest";
import {
  buildVoteSentence,
  parseVoteMarks,
  summarizeVotes,
  type VoteMember,
} from "./votes";

const members: VoteMember[] = [
  { id: "1", name: "甲", is_speaker: false },
  { id: "2", name: "乙", is_speaker: false },
  { id: "3", name: "丙", is_speaker: false },
  { id: "s", name: "議長", is_speaker: true },
];

describe("summarizeVotes", () => {
  it("未入力なら none", () => {
    expect(summarizeVotes(members, []).status).toBe("none");
  });
  it("一部だけなら partial", () => {
    const s = summarizeVotes(members, [{ member_id: "1", vote: "for" }]);
    expect(s.status).toBe("partial");
    expect(s.enteredCount).toBe(1);
  });
  it("議長は集計に入れない", () => {
    const s = summarizeVotes(members, [
      { member_id: "s", vote: "for" },
      { member_id: "1", vote: "for" },
      { member_id: "2", vote: "against" },
      { member_id: "3", vote: "absent" },
    ]);
    expect(s.voterCount).toBe(3);
    expect(s.status).toBe("complete");
    expect(s.byVote.against).toEqual(["乙"]);
    expect(s.speakerNames).toEqual(["議長"]);
  });
});

describe("buildVoteSentence", () => {
  const all = (vote: string) =>
    ["1", "2", "3"].map((id) => ({ member_id: id, vote }));

  it("全員賛成の文章", () => {
    expect(buildVoteSentence(summarizeVotes(members, all("for")))).toBe(
      "議員3人全員が賛成しました（議長は採決に加わりません）。"
    );
  });
  it("賛否が分かれたときは、反対などの名前を入れる", () => {
    const s = summarizeVotes(members, [
      { member_id: "1", vote: "for" },
      { member_id: "2", vote: "against" },
      { member_id: "3", vote: "recused" },
    ]);
    expect(buildVoteSentence(s)).toBe(
      "議員3人の賛否は、賛成1人、反対1人（乙）、退席1人（丙）でした（議長は採決に加わりません）。"
    );
  });
  it("未入力・一部入力のときは null", () => {
    expect(buildVoteSentence(summarizeVotes(members, []))).toBeNull();
    expect(
      buildVoteSentence(
        summarizeVotes(members, [{ member_id: "1", vote: "for" }])
      )
    ).toBeNull();
  });
});

describe("parseVoteMarks", () => {
  it("記号を賛否に直す", () => {
    expect(parseVoteMarks("○ ● 欠 退")).toEqual([
      "for",
      "against",
      "absent",
      "recused",
    ]);
  });
  it("不正な記号はエラー", () => {
    expect(() => parseVoteMarks("○x")).toThrow();
  });
});
