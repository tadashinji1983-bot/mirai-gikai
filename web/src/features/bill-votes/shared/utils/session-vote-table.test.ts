import { describe, expect, it } from "vitest";
import { buildSessionVoteRows, formatOtherVotes } from "./session-vote-table";

const members = [
  { id: "1", name: "甲", is_speaker: false },
  { id: "2", name: "乙", is_speaker: false },
  { id: "s", name: "議長", is_speaker: true },
];

describe("buildSessionVoteRows", () => {
  it("議員の順に記号を並べる（議長は含めない）", () => {
    const rows = buildSessionVoteRows(members, [
      {
        id: "b1",
        label: "議案1",
        voteResult: "可決",
        votes: [
          { member_id: "1", vote: "for" },
          { member_id: "2", vote: "against" },
        ],
      },
    ]);
    expect(rows).toHaveLength(1);
    expect(rows[0].marks).toEqual(["○", "●"]);
    expect(rows[0].summary.status).toBe("complete");
  });
  it("賛否が1人も入力されていない議案は出さない", () => {
    const rows = buildSessionVoteRows(members, [
      { id: "b1", label: "議案1", voteResult: null, votes: [] },
    ]);
    expect(rows).toEqual([]);
  });
  it("一部だけ入力の議案は、未入力の欄を null にして出す", () => {
    const rows = buildSessionVoteRows(members, [
      {
        id: "b1",
        label: "議案1",
        voteResult: null,
        votes: [{ member_id: "1", vote: "absent" }],
      },
    ]);
    expect(rows[0].marks).toEqual(["欠", null]);
    expect(rows[0].summary.status).toBe("partial");
  });
});

describe("formatOtherVotes", () => {
  it("いなければ「なし」、いれば人数と名前", () => {
    const rows = buildSessionVoteRows(members, [
      {
        id: "b1",
        label: "x",
        voteResult: null,
        votes: [
          { member_id: "1", vote: "for" },
          { member_id: "2", vote: "against" },
        ],
      },
    ]);
    expect(formatOtherVotes(rows[0].summary, "against")).toBe("1人（乙）");
    expect(formatOtherVotes(rows[0].summary, "absent")).toBe("なし");
  });
});
