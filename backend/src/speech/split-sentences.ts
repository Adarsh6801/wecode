/** Shorter pieces sound choppy, so they are joined to the next sentence. */
const MIN_LENGTH = 25;

/**
 * Splits a reply so its first sentence can play while the rest is generated.
 * Knows the danda (।) used in Hindi, Bengali, Marathi, Odia and Punjabi. A
 * full stop only counts before a space, so "3.5" and "nums.sort()" survive.
 */
export function splitSentences(text: string): string[] {
  const parts = text
    .split(/(?<=[.!?।॥])\s+|(?<=[।॥])|\n+/u)
    .map((part) => part.trim())
    .filter(Boolean);

  const sentences: string[] = [];
  let pending = '';
  for (const part of parts) {
    pending = pending ? `${pending} ${part}` : part;
    if (pending.length >= MIN_LENGTH) {
      sentences.push(pending);
      pending = '';
    }
  }
  if (pending) {
    const last = sentences.pop();
    sentences.push(last ? `${last} ${pending}` : pending);
  }
  return sentences;
}
