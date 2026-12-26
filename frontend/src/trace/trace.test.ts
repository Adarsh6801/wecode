import { describe, expect, it } from "vitest";
import { toMoments, type TraceStep } from "./trace";

const step = (values: string[], more: Partial<TraceStep> = {}): TraceStep => ({
  line: 2,
  changes: { i: "0" },
  vars: { i: "0" },
  board: { name: "nums", values, hidden: 0, pointers: { i: 0 } },
  returned: null,
  ...more,
});

describe("toMoments", () => {
  it("keeps the identity of values that swap places", () => {
    const [first, second] = toMoments({
      steps: [step(["3", "2", "3"]), step(["2", "3", "3"])],
      problem: null,
    });
    const ids = first.board!.cells.map(({ id }) => id);
    expect(second.board!.cells.map(({ id }) => id)).toEqual([
      ids[1],
      ids[0],
      ids[2],
    ]);
    expect(first.board!.marked).toEqual([]);
    expect(second.board!.marked).toEqual([0, 1]);
  });

  it("gives new values new ids", () => {
    const [, second] = toMoments({
      steps: [step(["1", "2"]), step(["1", "9", "2"])],
      problem: null,
    });
    const ids = second.board!.cells.map(({ id }) => id);
    expect(new Set(ids).size).toBe(3);
  });

  it("says what happened, and ends on the problem", () => {
    const moments = toMoments({
      steps: [step(["1"], { returned: "[1]" })],
      problem: { kind: "error", line: 3, message: "IndexError: too far" },
    });
    expect(moments[0].text).toBe("i = 0, Returns [1]");
    expect(moments[1]).toMatchObject({
      line: 3,
      isProblem: true,
      vars: { i: "0" },
      text: "Your code stops here: IndexError: too far",
    });
  });

  it("has nothing to show for code that does nothing", () => {
    expect(toMoments({ steps: [], problem: null })).toEqual([]);
  });
});
