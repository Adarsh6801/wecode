import { NEW_PROGRESS, type Progress } from './next-move.js';
import { explanations, scoreSession, totalOf } from './score.js';
import type { Turn } from './session.schema.js';

const turn = (fields: Partial<Turn>): Turn => ({
  role: 'learner',
  text: 'said',
  language: 'ta-IN',
  at: new Date(),
  ...fields,
});
const score = (
  progress: Partial<Progress>,
  { mode = 'practice' as 'practice' | 'interview', turns = [] as Turn[] } = {},
) =>
  scoreSession(
    { mode, progress: { ...NEW_PROGRESS, ...progress }, turns },
    null,
  ).rubric;

describe('scoreSession', () => {
  it('gives full marks for a lesson without help', () => {
    const progress = {
      ...NEW_PROGRESS,
      idea: true,
      complexity: true,
      complexityAsks: 1,
      code: 'correct' as const,
      codeTries: 1,
    };
    const full = scoreSession({ mode: 'practice', progress, turns: [] }, 4);
    expect(full).toEqual({
      overall: 4.8,
      rubric: { approach: 5, complexity: 5, communication: 4, code: 5 },
    });
    expect(totalOf(full)).toBe(19);
  });

  it('marks what was never reached, instead of failing it', () => {
    expect(
      scoreSession(
        { mode: 'practice', progress: NEW_PROGRESS, turns: [] },
        null,
      ),
    ).toEqual({
      overall: null,
      rubric: {
        approach: null,
        complexity: null,
        communication: null,
        code: null,
      },
    });
    // Asked for the complexity, then stopped.
    expect(score({ idea: true, complexityAsks: 1 }).complexity).toBeNull();
  });

  it('takes a mark off for each hint, but an own idea stays above half', () => {
    expect(score({ idea: true, misses: 1 }).approach).toBe(5);
    expect(score({ idea: true, hints: 1 }).approach).toBe(4);
    expect(score({ idea: true, hints: 2 }).approach).toBe(3);
    expect(score({ idea: true, ideaExplained: true, hints: 3 }).approach).toBe(
      1,
    );
    expect(
      score({ misses: 2 }, { turns: [turn({ verdict: 'partly' })] }).approach,
    ).toBe(2);
  });

  it('counts wrong tries in an interview, which has no hints', () => {
    expect(
      score({ idea: true, misses: 1 }, { mode: 'interview' }).approach,
    ).toBe(4);
  });

  it('scores the code by tries, and slow code above wrong code', () => {
    expect(score({ code: 'correct', codeTries: 2 }).code).toBe(4);
    expect(score({ code: 'correct', codeTries: 9 }).code).toBe(3);
    const sent = (verdict: Turn['verdict']) => [turn({ code: 'x', verdict })];
    const tried = { code: 'tried' as const, codeTries: 1 };
    expect(score(tried, { turns: sent('partly') }).code).toBe(3);
    expect(score(tried, { turns: sent('off_track') }).code).toBe(2);
  });

  it('judges communication only on explanations', () => {
    expect(
      explanations([
        turn({ role: 'tutor', text: 'question' }),
        turn({ text: 'two loops', verdict: 'partly' }),
        turn({ text: 'a hint please', verdict: 'not_an_answer' }),
        turn({ text: 'nums 3, 2, 4' }),
        turn({ text: 'check my code', verdict: 'on_track', code: 'x' }),
      ]),
    ).toEqual(['two loops']);
  });
});
