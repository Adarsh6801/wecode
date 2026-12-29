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

export type Skill = "approach" | "complexity" | "communication" | "code";

/** What the learner has done so far. */
export interface LearnerProgress {
  /** Days in a row, ending today or yesterday. */
  streak: number;
  practisedToday: boolean;
  solved: number;
  minutes: number;
  /** The problems they have tried, with their best score out of 5. */
  problems: {
    slug: string;
    solved: boolean;
    score: number | null;
    /** What to work on, going by their best attempt. */
    weak?: { skill: Skill; score: number };
  }[];
  /** The problems they practised today. */
  today?: string[];
  /** The problem they practised last. */
  last?: string;
}

const isSolved = (progress: LearnerProgress | undefined, slug: string) =>
  progress?.problems.some((tried) => tried.slug === slug && tried.solved) ??
  false;

/** The next problem still to solve, in checklist order, going round at the end. */
export function nextProblem(
  problems: Problem[],
  progress?: LearnerProgress,
  after?: string,
): Problem | undefined {
  const from = problems.findIndex(({ slug }) => slug === after) + 1;
  return [...problems.slice(from), ...problems.slice(0, from)].find(
    ({ slug }) => slug !== after && !isSolved(progress, slug),
  );
}

/** Where to pick up: the last problem, or the one after it once solved. */
export function continueWith(
  problems: Problem[],
  progress?: LearnerProgress,
): Problem | undefined {
  const last = problems.find(({ slug }) => slug === progress?.last);
  if (last && !isSolved(progress, last.slug)) return last;
  return nextProblem(problems, progress, last?.slug) ?? last;
}

/** Tried problems with a low score in some skill, the lowest first. */
export function toRevise(
  problems: Problem[],
  progress?: LearnerProgress,
): { problem: Problem; skill: Skill; score: number }[] {
  return (progress?.problems ?? [])
    .flatMap(({ slug, weak }) => {
      const problem = problems.find((each) => each.slug === slug);
      return problem && weak ? [{ problem, ...weak }] : [];
    })
    .sort((a, b) => a.score - b.score);
}

/** Has no factor in common with the count, so every problem gets its day. */
const DAILY_STEP = 37;

/** The same for everyone on that date. Hard ones are left out. */
export function dailyProblem(
  problems: Problem[],
  now: Date,
): Problem | undefined {
  const fit = problems.filter(({ difficulty }) => difficulty !== "Hard");
  const day =
    Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86_400_000;
  return fit[(day * DAILY_STEP) % fit.length];
}

/** How much of a week is solved, from 0 to 1. */
export function weekDone(
  { problems }: Week,
  progress?: LearnerProgress,
): { solved: number; share: number } {
  const solved = problems.filter(({ slug }) => isSolved(progress, slug)).length;
  return { solved, share: solved / problems.length };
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
export function searchProblems(
  problems: Problem[],
  query: string,
  difficulty?: Difficulty,
): Problem[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return problems.filter(({ title, topic, difficulty: own }) => {
    if (difficulty && own !== difficulty) return false;
    const text = `${title} ${topic}`.toLowerCase();
    return words.every((word) => text.includes(word));
  });
}

export const leetcodeUrl = (slug: string) =>
  `https://leetcode.com/problems/${slug}/`;
