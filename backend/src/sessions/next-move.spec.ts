import type { Judgement } from '../sarvam/prism.js';
import type { Mode } from '../problems/problems.js';
import { NEW_PROGRESS, nextMove, type Move } from './next-move.js';

type Step = Partial<Judgement> & { code?: boolean; timeUp?: boolean };

const miss: Step = { verdict: 'partly' };
const idea: Step = { verdict: 'on_track', idea: true };
const complexity: Step = { verdict: 'on_track', complexity: true };
const hint: Step = { verdict: 'not_an_answer', wants: 'hint' };
const solution: Step = { verdict: 'not_an_answer', wants: 'solution' };
const goodCode: Step = { verdict: 'on_track', code: true };
const badCode: Step = { verdict: 'off_track', code: true };

function play(steps: (Step | 'failed')[], mode: Mode = 'practice'): Move[] {
  let progress = NEW_PROGRESS;
  return steps.map((step) => {
    const { code, timeUp, ...judged } = step === 'failed' ? {} : step;
    const next = nextMove(progress, {
      mode,
      judgement:
        step === 'failed'
          ? undefined
          : { idea: false, complexity: false, wants: 'answer', ...judged },
      sentCode: code ?? false,
      timeUp: timeUp ?? false,
    });
    progress = next.progress;
    return next.move;
  });
}

describe('nextMove in practice', () => {
  it('goes from idea to complexity to code to wrap-up', () => {
    expect(play([idea, complexity, goodCode])).toEqual([
      'ask_complexity',
      'ask_code',
      'wrap_up',
    ]);
  });

  it('skips what the learner already said', () => {
    expect(play([{ ...idea, complexity: true }])).toEqual(['ask_code']);
    expect(play([goodCode])).toEqual(['ask_complexity']);
  });

  it('helps more with every miss, then explains', () => {
    expect(play([miss, miss, miss, miss, miss])).toEqual([
      'question',
      'hint',
      'big_hint',
      'explain',
      'complexity_hint',
    ]);
  });

  it('only gives the answer after two hints', () => {
    expect(play([solution, solution, solution])).toEqual([
      'hint',
      'big_hint',
      'explain',
    ]);
  });

  it('gives hints on request', () => {
    expect(play([hint, hint, hint])).toEqual(['hint', 'big_hint', 'explain']);
  });

  it('does not count questions as misses', () => {
    const other: Step = { verdict: 'not_an_answer', wants: 'other' };
    expect(play([other, other, miss])).toEqual([
      'clarify',
      'clarify',
      'question',
    ]);
  });

  it('explains the complexity after two wrong answers', () => {
    expect(play([idea, miss, miss, miss])).toEqual([
      'ask_complexity',
      'complexity_hint',
      'explain_complexity',
      'await_code',
    ]);
  });

  it('keeps working on code until it is right', () => {
    expect(play([idea, complexity, hint, badCode, badCode, goodCode])).toEqual([
      'ask_complexity',
      'ask_code',
      'code_hint',
      'fix_code',
      'fix_code',
      'wrap_up',
    ]);
  });

  it('stops when the learner wants to', () => {
    expect(play([{ verdict: 'not_an_answer', wants: 'finish' }])).toEqual([
      'wrap_up',
    ]);
  });

  it('carries on when judging fails', () => {
    expect(play(['failed', idea, 'failed'])).toEqual([
      'question',
      'ask_complexity',
      'complexity_hint',
    ]);
  });
});

describe('nextMove in an interview', () => {
  it('never helps', () => {
    expect(play([hint, solution], 'interview')).toEqual([
      'refuse_help',
      'refuse_help',
    ]);
  });

  it('moves on when the approach does not come', () => {
    expect(
      play([miss, miss, miss, miss, badCode, badCode], 'interview'),
    ).toEqual([
      'follow_up',
      'follow_up',
      'ask_complexity',
      'ask_code',
      'test_code',
      'wrap_up',
    ]);
  });

  it('wraps up when time runs out', () => {
    expect(play([{ ...miss, timeUp: true }], 'interview')).toEqual(['wrap_up']);
  });
});
