import type { TaughtProblem } from '../problems/problems.js';
import { weakestOf, type Rubric } from './score.js';
import type { Session } from './session.schema.js';

/** A part of the notes. Everything here is ours, so it can be translated once. */
export interface NotesPart {
  heading: string;
  text: string;
  /** For things like O(n), which are the same in every language. */
  keep?: boolean;
}

const TIPS: Record<keyof Rubric, string> = {
  approach:
    'Before you write code, say the slow way first, and then ask what work it repeats.',
  complexity:
    'Count how many times each item is visited, and say what happens when the input grows.',
  communication:
    'Explain it in small steps: what you keep, what you check, and why it works.',
  code: 'Before you send your code, run it by hand on the example, line by line.',
};

/**
 * What to remember from a lesson. It comes from the teaching notes and the
 * score, not from a model, so it can't get the approach wrong.
 */
export function lessonNotes(
  { notes }: TaughtProblem,
  { progress, rubric }: Pick<Session, 'progress' | 'rubric'>,
): NotesPart[] {
  // Someone who stopped early may still want to solve it.
  if (!progress.idea)
    return [{ heading: 'Think about this', text: notes.hint }];
  const parts: NotesPart[] = [{ heading: 'The idea', text: notes.idea }];
  if (progress.complexity || progress.complexityAsks > 1) {
    parts.push({
      heading: 'Time complexity',
      text: notes.complexity,
      keep: true,
    });
  }
  if (progress.code !== 'correct' && notes.mistakes[0]) {
    parts.push({ heading: 'Watch out for', text: notes.mistakes[0] });
  }
  const weak = rubric && weakestOf(rubric);
  if (weak) parts.push({ heading: 'Next time', text: TIPS[weak.skill] });
  return parts;
}
