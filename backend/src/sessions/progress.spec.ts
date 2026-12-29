import { NEW_PROGRESS, type Progress } from './next-move.js';
import {
  inWords,
  isTimeZone,
  summarise,
  type PastSession,
} from './progress.js';

const NOW = new Date('2026-12-28T10:00:00Z');
const session = (
  at: string,
  progress: Partial<Progress> = {},
  problemSlug = 'two-sum',
): PastSession => {
  const start = new Date(at).getTime();
  const turn = (role: 'tutor' | 'learner', minutes: number) => ({
    role,
    text: '',
    language: 'ta-IN' as const,
    at: new Date(start + minutes * 60_000),
  });
  return {
    problemSlug,
    mode: 'practice',
    progress: { ...NEW_PROGRESS, ...progress },
    turns: [turn('tutor', 0), turn('learner', 1), turn('tutor', 60)],
  };
};
const sum = (sessions: PastSession[], zone = 'Asia/Kolkata') =>
  summarise(sessions, NOW, zone);

describe('summarise', () => {
  it('starts at nothing', () => {
    const progress = sum([]);
    expect(progress).toEqual({
      streak: 0,
      practisedToday: false,
      solved: 0,
      minutes: 0,
      problems: [],
      today: [],
      last: undefined,
    });
    expect(inWords(progress)).toContain('not practised yet');
  });

  it('counts days in a row, and keeps a streak that today can extend', () => {
    const days = ['2026-12-24', '2026-12-26', '2026-12-27'].map((day) =>
      session(`${day}T06:00:00Z`),
    );
    expect(sum(days)).toMatchObject({ streak: 2, practisedToday: false });
    const today = [...days, session('2026-12-28T06:00:00Z')];
    expect(sum(today)).toMatchObject({ streak: 3, practisedToday: true });
    expect(sum([session('2026-12-26T06:00:00Z')]).streak).toBe(0);
  });

  it('counts days on the learner’s calendar', () => {
    // Half past midnight on the 28th in India, still the 27th in London.
    const late = [session('2026-12-27T19:00:00Z')];
    expect(sum(late).practisedToday).toBe(true);
    expect(sum(late, 'Europe/London').practisedToday).toBe(false);
    expect(isTimeZone('Mars/Base')).toBe(false);
  });

  it('keeps the best attempt at each problem', () => {
    const { problems, solved, last, today } = sum([
      session('2026-12-27T06:00:00Z', {
        idea: true,
        complexity: true,
        code: 'correct',
        codeTries: 2,
      }),
      // A short, perfect start doesn't beat a finished session.
      session('2026-12-28T06:00:00Z', { idea: true }),
      session('2026-12-26T06:00:00Z', { misses: 1 }, 'valid-anagram'),
    ]);
    expect(problems).toEqual([
      { slug: 'two-sum', solved: true, score: 4.7 },
      {
        slug: 'valid-anagram',
        solved: false,
        score: 1,
        weak: { skill: 'approach', score: 1 },
      },
    ]);
    expect(today).toEqual(['two-sum']);
    expect({ solved, last }).toEqual({ solved: 1, last: 'two-sum' });
  });

  it('drops a weak skill once a better attempt replaces it', () => {
    const weak = session('2026-12-27T06:00:00Z', {
      idea: true,
      complexity: true,
      complexityAsks: 3,
    });
    expect(sum([weak]).problems[0].weak).toEqual({
      skill: 'complexity',
      score: 3,
    });
    const better = session('2026-12-28T06:00:00Z', {
      idea: true,
      complexity: true,
      complexityAsks: 1,
    });
    expect(sum([weak, better]).problems[0].weak).toBeUndefined();
  });

  it('leaves out long pauses, and sessions where nothing was said', () => {
    expect(sum([session('2026-12-28T06:00:00Z')]).minutes).toBe(4);
    const opened = session('2026-12-28T06:00:00Z');
    opened.turns = opened.turns.slice(0, 1);
    expect(sum([opened]).streak).toBe(0);
  });
});
