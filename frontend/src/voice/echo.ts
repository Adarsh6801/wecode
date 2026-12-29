const wordsOf = (text: string) =>
  text.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];

/** Fewer words than this are too few to tell, so they count as the learner's. */
const MIN_WORDS = 3;
const SAME = 0.7;

/** Whether what was heard is just the tutor's own voice from the speaker. */
export function isEcho(heard: string, spoken: string): boolean {
  const words = wordsOf(heard);
  if (words.length < MIN_WORDS) return false;
  const own = new Set(wordsOf(spoken));
  return words.filter((word) => own.has(word)).length / words.length >= SAME;
}
