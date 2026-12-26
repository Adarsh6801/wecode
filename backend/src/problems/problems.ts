import { AUTO_NOTES } from './auto-notes.js';
import { PROBLEM_LIST } from './problem-list.js';
import { PROBLEM_NOTES } from './problem-notes.js';

export const MODES = ['practice', 'interview'] as const;
export type Mode = (typeof MODES)[number];

export interface ListedProblem {
  /** The same as on LeetCode. */
  slug: string;
  title: string;
  week: number;
  topic: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
}

/** What the tutor teaches from. Only the statement and example are public. */
export interface ProblemNotes {
  /** In our own words, since LeetCode's text is theirs. */
  statement: string;
  example: string;
  /**
   * The example as Python arguments, for tracing the learner's code. Missing
   * when the problem asks for a class instead of a function.
   */
  args?: string;
  /** The approach to reach, given to the tutor only once it may say it. */
  idea: string;
  complexity: string;
  mistakes: string[];
  /** Said to the learner, each one helping more than the last. */
  question: string;
  hint: string;
  bigHint: string;
  /** Words that give the idea away, until the learner says them first. */
  giveaways: string[];
}

export type TaughtProblem = ListedProblem & { notes: ProblemNotes };

export const PROBLEMS = PROBLEM_LIST.map((problem) => ({
  ...problem,
  /** Whether the notes were written by hand or by Sarvam 105B. */
  notes:
    problem.slug in PROBLEM_NOTES ? ('written' as const) : ('auto' as const),
  /** The example as Python arguments, to run the learner's code on. */
  args: (PROBLEM_NOTES[problem.slug] ?? AUTO_NOTES[problem.slug])?.args,
}));

export function findProblem(slug: string): TaughtProblem | undefined {
  const problem = PROBLEM_LIST.find((listed) => listed.slug === slug);
  const notes: ProblemNotes | undefined =
    PROBLEM_NOTES[slug] ?? AUTO_NOTES[slug];
  return problem && notes && { ...problem, notes };
}
