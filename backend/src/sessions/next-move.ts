import type { Judgement } from '../sarvam/prism.js';
import type { Mode } from '../problems/problems.js';

/** What the tutor does next. The model only puts it into words. */
export const MOVES = [
  'open',
  'question',
  'hint',
  'big_hint',
  'explain',
  'clarify',
  'board',
  'refuse_help',
  'follow_up',
  'ask_complexity',
  'complexity_hint',
  'explain_complexity',
  'ask_code',
  'await_code',
  'code_hint',
  'fix_code',
  'test_code',
  'wrap_up',
] as const;

export type Move = (typeof MOVES)[number];

/** How far the learner has got. Saved with the session. */
export interface Progress {
  /** They have an efficient approach: their own, or one the tutor explained. */
  idea: boolean;
  /** The tutor had to explain the approach. */
  ideaExplained: boolean;
  /** They gave the time complexity themselves. */
  complexity: boolean;
  complexityAsks: number;
  code: 'none' | 'tried' | 'correct';
  codeAsks: number;
  codeTries: number;
  /** Answers that didn't reach the approach. */
  misses: number;
  hints: number;
  solutionAsks: number;
}

export const NEW_PROGRESS: Progress = {
  idea: false,
  ideaExplained: false,
  complexity: false,
  complexityAsks: 0,
  code: 'none',
  codeAsks: 0,
  codeTries: 0,
  misses: 0,
  hints: 0,
  solutionAsks: 0,
};

interface Situation {
  mode: Mode;
  /** Undefined when judging failed; the tutor then just carries on. */
  judgement?: Judgement;
  sentCode: boolean;
  timeUp: boolean;
}

/** An interviewer moves on instead of waiting for the approach for ever. */
const INTERVIEW_MISSES = 3;
const INTERVIEW_CODE_TRIES = 2;

/** Decides the tutor's next move, so that no answer depends on a model's mood. */
export function nextMove(
  before: Progress,
  { mode, judgement, sentCode, timeUp }: Situation,
): { move: Move; progress: Progress } {
  const progress = { ...before };
  const done = (move: Move) => ({ move, progress });

  if (sentCode) {
    progress.codeTries += 1;
    progress.code = judgement?.verdict === 'on_track' ? 'correct' : 'tried';
    if (progress.code === 'correct') progress.idea = true;
  } else if (judgement) {
    progress.idea ||= judgement.idea;
    progress.complexity ||= judgement.complexity && progress.idea;
  }
  const wants = sentCode ? 'answer' : (judgement?.wants ?? 'answer');
  const wantsHelp = wants === 'hint' || wants === 'solution';
  const offTopic = wants === 'other' || judgement?.verdict === 'not_an_answer';

  if (timeUp || wants === 'finish') return done('wrap_up');

  if (sentCode && progress.code === 'tried') {
    if (mode === 'practice') return done('fix_code');
    return done(
      progress.codeTries >= INTERVIEW_CODE_TRIES ? 'wrap_up' : 'test_code',
    );
  }

  if (mode === 'interview' && wantsHelp) return done('refuse_help');

  const ideaSettled =
    progress.idea ||
    (mode === 'interview' && progress.misses >= INTERVIEW_MISSES);
  if (!ideaSettled) {
    if (mode === 'interview') {
      if (offTopic) return done('clarify');
      progress.misses += 1;
      if (progress.misses < INTERVIEW_MISSES) return done('follow_up');
      // Falls through to the complexity of whatever approach they have.
    } else {
      if (wants === 'solution') {
        progress.solutionAsks += 1;
        if (progress.solutionAsks > 1) return explain();
        progress.hints += 1;
        return done('big_hint');
      }
      if (wants === 'hint') {
        progress.hints += 1;
        return progress.hints > 2
          ? explain()
          : done(progress.hints > 1 ? 'big_hint' : 'hint');
      }
      if (offTopic) return done('clarify');
      progress.misses += 1;
      // One question, then help that grows with every miss.
      if (progress.misses === 1) return done('question');
      progress.hints += 1;
      return progress.hints > 2
        ? explain()
        : done(progress.hints > 1 ? 'big_hint' : 'hint');
    }
  }

  if (!progress.complexity && progress.complexityAsks < 3) {
    if (offTopic && !wantsHelp && progress.complexityAsks > 0)
      return done('clarify');
    progress.complexityAsks += 1;
    if (progress.complexityAsks === 1) return done('ask_complexity');
    if (mode === 'practice') {
      if (progress.complexityAsks === 2 && wants !== 'solution')
        return done('complexity_hint');
      progress.complexityAsks = 3;
      if (progress.code !== 'correct') {
        progress.codeAsks = 1; // it ends by asking for the code
        return done('explain_complexity');
      }
    }
    progress.complexityAsks = 3; // an interviewer asks once and moves on
  }

  if (progress.code === 'correct') return done('wrap_up');
  progress.codeAsks += 1;
  if (progress.codeAsks === 1) return done('ask_code');
  return done(wantsHelp ? 'code_hint' : 'await_code');

  /** After this the learner has the approach, so the session can move on. */
  function explain() {
    progress.ideaExplained = true;
    progress.idea = true;
    progress.complexityAsks = 1; // explaining ends by asking for it
    return done('explain');
  }
}
