import { describe, expect, it } from "vitest";
import {
  byWeek,
  continueWith,
  dailyProblem,
  nextProblem,
  searchProblems,
  toRevise,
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
  today: [],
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

  it("lists what to practise again, the weakest first", () => {
    expect(toRevise(problems)).toEqual([]);
    const done = progress("3Sum", "Two Sum");
    done.problems[0].weak = { skill: "code", score: 3 };
    done.problems[1].weak = { skill: "complexity", score: 1 };
    expect(
      toRevise(problems, done).map(({ problem, skill }) => [
        problem.title,
        skill,
      ]),
    ).toEqual([
      ["Two Sum", "complexity"],
      ["3Sum", "code"],
    ]);
  });

  it("gives each day its own problem, but never a hard one", () => {
    const many = Array.from({ length: 10 }, (_, index) => ({
      ...problem(`P${index}`, 1, "Arrays"),
      difficulty: index === 4 ? ("Hard" as const) : ("Easy" as const),
    }));
    const on = (day: number, hour = 9) =>
      dailyProblem(many, new Date(2026, 11, day, hour))?.title;
    expect(on(29, 0)).toBe(on(29, 23));
    const days = Array.from({ length: 9 }, (_, day) => on(day + 1));
    expect(new Set(days).size).toBe(9);
    expect(days).not.toContain("P4");
    expect(dailyProblem([], new Date())).toBeUndefined();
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
