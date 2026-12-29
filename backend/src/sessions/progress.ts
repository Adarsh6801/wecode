import { PROBLEMS } from '../problems/problems.js';
import {
  scoreSession,
  totalOf,
  weakestOf,
  type Score,
  type WeakSkill,
} from './score.js';
import type { Session } from './session.schema.js';

/** What a learner has done so far, for the home screen. */
export interface LearnerProgress {
  /** Days in a row, ending today or yesterday. */
  streak: number;
  practisedToday: boolean;
  solved: number;
  minutes: number;
  problems: {
    slug: string;
    solved: boolean;
    score: number | null;
    /** What to work on, going by their best attempt. */
    weak?: WeakSkill;
  }[];
  /** The problems they practised today. */
  today: string[];
  /** The problem they practised last. */
  last?: string;
}

export type PastSession = Pick<
  Session,
  'problemSlug' | 'mode' | 'progress' | 'rubric' | 'turns'
>;

/** A longer silence means they had put it down, so it isn't practice. */
const MAX_PAUSE_MS = 3 * 60_000;
const DAY_MS = 86_400_000;

export function summarise(
  sessions: PastSession[],
  now: Date,
  timeZone: string,
): LearnerProgress {
  // Opening a problem and leaving isn't practice.
  const practised = sessions.filter(({ turns }) =>
    turns.some(({ role }) => role === 'learner'),
  );
  const best = new Map<string, { solved: boolean; score: Score }>();
  const days = new Set<number>();
  const today = dayOf(now, timeZone);
  const doneToday = new Set<string>();
  let milliseconds = 0;
  let last: { slug: string; at: number } | undefined;

  for (const session of practised) {
    const { problemSlug: slug, turns, progress, rubric } = session;
    const score = scoreSession(session, rubric?.communication ?? null);
    const before = best.get(slug);
    best.set(slug, {
      solved: progress.code === 'correct' || before?.solved === true,
      score:
        before && totalOf(before.score) >= totalOf(score)
          ? before.score
          : score,
    });
    turns.forEach(({ role, at }, index) => {
      if (role === 'learner') {
        const day = dayOf(at, timeZone);
        days.add(day);
        if (day === today) doneToday.add(slug);
      }
      if (index > 0) {
        const pause = at.getTime() - turns[index - 1].at.getTime();
        milliseconds += Math.min(pause, MAX_PAUSE_MS);
      }
    });
    const at = turns.at(-1)!.at.getTime();
    if (!last || at > last.at) last = { slug, at };
  }

  const practisedToday = days.has(today);
  let streak = 0;
  // Today still has time left, so a streak from yesterday isn't lost yet.
  for (let day = practisedToday ? today : today - 1; days.has(day); day -= 1) {
    streak += 1;
  }
  return {
    streak,
    practisedToday,
    solved: [...best.values()].filter(({ solved }) => solved).length,
    minutes: Math.round(milliseconds / 60_000),
    problems: [...best].map(([slug, { solved, score }]) => ({
      slug,
      solved,
      score: score.overall,
      weak: weakestOf(score.rubric),
    })),
    today: [...doneToday],
    last: last?.slug,
  };
}

/** Counts days on the learner's calendar, not the server's. */
function dayOf(date: Date, timeZone: string): number {
  const [year, month, day] = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
    .format(date)
    .split('-')
    .map(Number);
  return Date.UTC(year, month - 1, day) / DAY_MS;
}

export function isTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat('en', { timeZone });
    return true;
  } catch {
    return false;
  }
}

/** Said aloud when the learner asks for their progress. */
export function inWords({ streak, solved, minutes }: LearnerProgress): string {
  if (minutes === 0 && solved === 0 && streak === 0) {
    return 'You have not practised yet. Say continue to begin your first problem.';
  }
  const days = streak === 1 ? '1 day' : `${streak} days`;
  return `Your streak is ${days}. You have solved ${solved} of ${PROBLEMS.length} problems, and practised for ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}.`;
}
