import type { Session } from './session.schema.js';

/** Out of 5 each. Null when the session ended before reaching it. */
export interface Rubric {
  approach: number | null;
  complexity: number | null;
  communication: number | null;
  code: number | null;
}

export interface Score {
  /** The average of what was reached, to one decimal. */
  overall: number | null;
  rubric: Rubric;
}

type Scored = Pick<Session, 'mode' | 'progress' | 'turns'>;

/**
 * Scores what the learner did from the saved progress, by fixed rules, so the
 * same session always gets the same score. How clearly they explained things
 * is the one part a rule can't see, so Prism rates that.
 */
export function scoreSession(
  { mode, progress, turns }: Scored,
  communication: number | null,
): Score {
  const rubric: Rubric = {
    approach: approach(mode, progress, turns),
    complexity: complexity(progress),
    communication,
    code: code(progress, turns),
  };
  const reached = parts(rubric).filter((part) => part !== null);
  const overall = reached.length
    ? Math.round((10 * sum(reached)) / reached.length) / 10
    : null;
  return { overall, rubric };
}

/** At this or below, a skill is worth practising again. */
const WEAK = 3;

export interface WeakSkill {
  skill: keyof Rubric;
  score: number;
}

/** The skill they scored lowest on, if any of those they reached was low. */
export function weakestOf(rubric: Rubric): WeakSkill | undefined {
  return SKILLS.flatMap((skill) => {
    const score = rubric[skill];
    return score !== null && score <= WEAK ? [{ skill, score }] : [];
  }).sort((a, b) => a.score - b.score)[0];
}

const SKILLS = ['approach', 'complexity', 'communication', 'code'] as const;

/** For picking a best attempt, where stopping early must not win. */
export const totalOf = ({ rubric }: Score): number =>
  sum(parts(rubric).filter((part) => part !== null));

const parts = (rubric: Rubric): (number | null)[] => [
  rubric.approach,
  rubric.complexity,
  rubric.communication,
  rubric.code,
];

const sum = (values: number[]) =>
  values.reduce((total, value) => total + value, 0);

function approach(
  mode: Scored['mode'],
  { idea, ideaExplained, misses, hints }: Scored['progress'],
  turns: Scored['turns'],
): number | null {
  if (idea && !ideaExplained) {
    // An interviewer gives no hints, so there it's the wrong tries that count.
    const help = mode === 'practice' ? hints : misses;
    return Math.max(3, 5 - help);
  }
  if (misses === 0 && hints === 0 && !ideaExplained) return null;
  const partly = turns.some(
    ({ verdict, code: sent }) => verdict === 'partly' && !sent,
  );
  return partly ? 2 : 1;
}

function complexity({
  complexity: given,
  complexityAsks,
}: Scored['progress']): number | null {
  if (given) return Math.max(3, 6 - Math.max(1, complexityAsks));
  // Asked once and then stopped: they never got to answer.
  return complexityAsks > 1 ? 1 : null;
}

function code(
  { code: state, codeTries }: Scored['progress'],
  turns: Scored['turns'],
): number | null {
  if (state === 'none') return null;
  if (state === 'correct') return Math.max(3, 6 - codeTries);
  const last = turns.findLast((turn) => turn.code !== undefined);
  return last?.verdict === 'partly' ? 3 : 2;
}

/** The learner's own words, which are what communication is judged on. */
export function explanations(turns: Session['turns']): string[] {
  return turns
    .filter(
      ({ role, code: sent, verdict }) =>
        role === 'learner' && !sent && verdict && verdict !== 'not_an_answer',
    )
    .map(({ text }) => text);
}

/** Said aloud when the learner asks for their score. */
export function describeScore({ overall, rubric }: Score): string {
  if (overall === null) {
    return 'There is no score, because you stopped before there was anything to score.';
  }
  const each = [
    ['Approach', rubric.approach],
    ['Complexity', rubric.complexity],
    ['Communication', rubric.communication],
    ['Code', rubric.code],
  ] as const;
  const said = each.map(
    ([name, value]) => `${name}: ${value ?? 'not reached'}.`,
  );
  return `Your score is ${overall} out of 5. ${said.join(' ')}`;
}
