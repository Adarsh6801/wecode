import type { TaughtProblem } from '../problems/problems.js';
import type { Move } from './next-move.js';

/** Moves that must leave the approach for the learner to find. */
const GUARDED: ReadonlySet<Move> = new Set([
  'open',
  'question',
  'hint',
  'big_hint',
  'clarify',
  'board',
  'refuse_help',
  'follow_up',
]);

/**
 * Words in a reply that give the approach away too early. Words the learner has
 * already used are fine, and so is everything once they have the approach.
 */
export function giveaways(
  reply: string,
  {
    problem,
    move,
    hasIdea,
    learnerSaid,
  }: {
    problem: TaughtProblem;
    move: Move;
    hasIdea: boolean;
    learnerSaid: string[];
  },
): string[] {
  if (hasIdea || !GUARDED.has(move)) return [];
  const said = learnerSaid.join('\n').toLowerCase();
  const told = reply.toLowerCase();
  return problem.notes.giveaways.filter((word) => {
    const term = word.toLowerCase();
    return contains(told, term) && !contains(said, term);
  });
}

/** Matches from the start of a word, so "stack" isn't found in "haystack". */
function contains(text: string, term: string): boolean {
  const pattern = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?<![\\p{L}\\p{M}])${pattern}`, 'u').test(text);
}
