import { describe, expect, it } from "vitest";
import {
  byWeek,
  continueWith,
  nextProblem,
  searchProblems,
  weekDone,
  type LearnerProgress,
  type Problem,
} from "./problems";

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

const progress = (last: string, ...solved: string[]): LearnerProgress => ({
  streak: 1,
  practisedToday: true,
  solved: solved.length,
  minutes: 5,
  problems: [last, ...solved].map((slug) => ({
    slug,
    solved: solved.includes(slug),
    score: 4,
  })),
  last,
});

describe("problems", () => {
  it("continues the last problem, then the next one still to solve", () => {
    const continued = (done?: LearnerProgress) =>
      continueWith(problems, done)?.title;
    expect(continued()).toBe("Coin Change");
    expect(continued(progress("Two Sum"))).toBe("Two Sum");
    expect(continued(progress("Two Sum", "Two Sum"))).toBe("3Sum");
    expect(continued(progress("3Sum", "3Sum", "Coin Change"))).toBe("Two Sum");
    const all = progress("3Sum", "3Sum", "Coin Change", "Two Sum");
    expect(continued(all)).toBe("3Sum");
    expect(nextProblem(problems, all, "3Sum")).toBeUndefined();
  });

  it("shows how much of a week is solved", () => {
    const [week] = byWeek(problems);
    expect(weekDone(week, progress("3Sum", "3Sum"))).toEqual({
      solved: 1,
      share: 0.5,
    });
    expect(weekDone(week).solved).toBe(0);
  });

  it("filters by difficulty, with or without words", () => {
    expect(searchProblems(problems, "", "Easy")).toHaveLength(3);
    expect(searchProblems(problems, "sum", "Hard")).toHaveLength(0);
  });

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
