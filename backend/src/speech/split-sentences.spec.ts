import { splitSentences } from './split-sentences.js';

describe('splitSentences', () => {
  it('splits a reply into sentences long enough to speak', () => {
    expect(
      splitSentences(
        'That works for a small list. How could you avoid checking every pair?',
      ),
    ).toEqual([
      'That works for a small list.',
      'How could you avoid checking every pair?',
    ]);
  });

  it('splits on the danda, with or without a space after it', () => {
    expect(
      splitSentences('यह छोटी list के लिए ठीक है।अब बड़ी list के बारे में सोचिए।'),
    ).toHaveLength(2);
  });

  it('joins short pieces instead of speaking them alone', () => {
    expect(
      splitSentences('Yes! Good. Now tell me the time complexity.'),
    ).toEqual(['Yes! Good. Now tell me the time complexity.']);
    expect(splitSentences('What is the time complexity here? Try it.')).toEqual(
      ['What is the time complexity here? Try it.'],
    );
  });

  it('leaves decimals and method calls alone', () => {
    expect(splitSentences('Call nums.sort() and it takes 3.5 ms')).toHaveLength(
      1,
    );
  });

  it('returns nothing for blank text', () => {
    expect(splitSentences(' \n ')).toEqual([]);
  });
});
