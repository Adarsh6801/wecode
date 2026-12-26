export type Difficulty = "Easy" | "Medium" | "Hard";
export type Mode = "practice" | "interview";

export interface Problem {
  /** The same as on LeetCode. */
  slug: string;
  title: string;
  week: number;
  topic: string;
  difficulty: Difficulty;
  /** Who wrote the tutor's notes: us, or Sarvam 105B. */
  notes: "written" | "auto";
  /** The example as Python arguments. Missing when code can't be traced. */
  args?: string;
}

export interface ProblemDetails extends Problem {
  statement?: string;
  /** The statement in the learner's language, if it isn't English. */
  translation?: string;
  example?: string;
}

export interface Week {
  number: number;
  topic: string;
  problems: Problem[];
}

export function byWeek(problems: Problem[]): Week[] {
  const weeks = new Map<number, Week>();
  for (const problem of problems) {
    const { week: number, topic } = problem;
    const week = weeks.get(number) ?? { number, topic, problems: [] };
    week.problems.push(problem);
    weeks.set(number, week);
  }
  return [...weeks.values()].sort((a, b) => a.number - b.number);
}

/** Matches every word typed, in any order, against the title and topic. */
export function searchProblems(problems: Problem[], query: string): Problem[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return problems.filter(({ title, topic }) => {
    const text = `${title} ${topic}`.toLowerCase();
    return words.every((word) => text.includes(word));
  });
}

export const leetcodeUrl = (slug: string) =>
  `https://leetcode.com/problems/${slug}/`;
