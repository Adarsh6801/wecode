import type { Verdict } from '../sarvam/prism.js';
import { buildMessages, isStuck } from './tutor-prompt.js';

const verdicts = (...list: (Verdict | undefined)[]) =>
  list.map((verdict) => ({ verdict }));

describe('isStuck', () => {
  it('needs two misses in a row', () => {
    expect(isStuck(verdicts('partly'))).toBe(false);
    expect(isStuck(verdicts('partly', 'off_track'))).toBe(true);
    expect(isStuck(verdicts('partly', 'off_track', 'on_track'))).toBe(false);
    expect(isStuck(verdicts('partly', 'on_track', 'partly'))).toBe(false);
  });

  it('ignores turns that were not answers or not judged', () => {
    expect(
      isStuck(verdicts('partly', undefined, 'not_an_answer', 'partly')),
    ).toBe(true);
  });
});

describe('buildMessages', () => {
  it('uses English for turns from before a language switch', () => {
    const turns = [
      { role: 'learner', text: 'தமிழ்', language: 'ta-IN', english: 'Tamil' },
      { role: 'tutor', text: 'சரி', language: 'ta-IN' },
      { role: 'learner', text: 'മലയാളം', language: 'ml-IN', english: 'no' },
    ] as const;
    const contents = buildMessages([...turns], 'ml-IN').map((m) => m.content);
    expect(contents.slice(1)).toEqual(['Tamil', 'சரி', 'മലയാളം']);
  });

  it('starts with the learner and includes their code', () => {
    const messages = buildMessages(
      [
        { role: 'tutor', text: 'Hello', language: 'ta-IN' },
        {
          role: 'learner',
          text: 'Check this',
          language: 'ta-IN',
          code: 'x = 1',
        },
      ],
      'ta-IN',
    );
    expect(messages.map(({ role }) => role)).toEqual(['system', 'user']);
    expect(messages[0].content).toContain('Tamil');
    expect(messages[0].content).toContain('line by line');
    expect(messages[1].content).toContain('1: x = 1');
  });
});
