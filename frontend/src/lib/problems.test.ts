import { describe, expect, it } from "vitest";
import { byWeek, searchProblems, type Problem } from "./problems";

const problem = (title: string, week: number, topic: string): Problem => ({
  slug: title,
  title,
  week,
  topic,
  difficulty: "Easy",
  notes: "auto",
});
const problems = [
  problem("Coin Change", 7, "Dynamic Programming"),
  problem("Two Sum", 1, "Arrays"),
  problem("3Sum", 1, "Arrays"),
];

describe("problems", () => {
  it("groups by week, in order", () => {
    expect(
      byWeek(problems).map((week) => [week.number, week.problems.length]),
    ).toEqual([
      [1, 2],
      [7, 1],
    ]);
  });

  it("finds problems by any words of the title or topic", () => {
    const titles = (query: string) =>
      searchProblems(problems, query).map(({ title }) => title);
    expect(titles("change coin")).toEqual(["Coin Change"]);
    expect(titles(" SUM ")).toEqual(["Two Sum", "3Sum"]);
    expect(titles("arrays two")).toEqual(["Two Sum"]);
    expect(titles("graph")).toEqual([]);
  });
});
