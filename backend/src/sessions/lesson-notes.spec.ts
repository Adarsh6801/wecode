import { findProblem } from '../problems/problems.js';
import { lessonNotes } from './lesson-notes.js';
import { NEW_PROGRESS, type Progress } from './next-move.js';

const problem = findProblem('two-sum')!;
const headings = (progress: Partial<Progress>, approach = 5) =>
  lessonNotes(problem, {
    progress: { ...NEW_PROGRESS, ...progress },
    rubric: { approach, complexity: null, communication: null, code: null },
  }).map(({ heading }) => heading);

describe('lessonNotes', () => {
  it('keeps the approach secret from someone who stopped before it', () => {
    const notes = lessonNotes(problem, { progress: NEW_PROGRESS });
    expect(notes).toEqual([
      { heading: 'Think about this', text: problem.notes.hint },
    ]);
  });

  it('has what they reached, and what to work on', () => {
    expect(headings({ idea: true })).toEqual(['The idea', 'Watch out for']);
    expect(headings({ idea: true, complexity: true, code: 'correct' })).toEqual(
      ['The idea', 'Time complexity'],
    );
    expect(headings({ idea: true, code: 'correct' }, 2)).toEqual([
      'The idea',
      'Next time',
    ]);
  });
});
