import { findProblem, PROBLEMS } from '../problems/problems.js';
import { giveaways } from './giveaways.js';
import { MOVES, NEW_PROGRESS } from './next-move.js';
import { buildMessages, type Lesson } from './tutor-prompt.js';

const twoSum = findProblem('two-sum')!;
const lesson = (changes: Partial<Lesson>): Lesson => ({
  problem: twoSum,
  mode: 'practice',
  move: 'question',
  progress: NEW_PROGRESS,
  language: 'ta-IN',
  turns: [],
  ...changes,
});

describe('buildMessages', () => {
  it('uses English for turns from before a language switch', () => {
    const contents = buildMessages(
      lesson({
        language: 'ml-IN',
        turns: [
          {
            role: 'learner',
            text: 'தமிழ்',
            language: 'ta-IN',
            english: 'Tamil',
          },
          { role: 'tutor', text: 'சரி', language: 'ta-IN' },
          { role: 'learner', text: 'മലയാളം', language: 'ml-IN', english: 'no' },
        ],
      }),
    ).map((message) => message.content);
    expect(contents.slice(1)).toEqual(['Tamil', 'சரி', 'മലയാളം']);
  });

  it('starts with the learner and numbers the lines of code', () => {
    const messages = buildMessages(
      lesson({
        move: 'fix_code',
        turns: [
          { role: 'tutor', text: 'Hello', language: 'ta-IN' },
          { role: 'learner', text: 'Look', language: 'ta-IN', code: 'x = 1' },
        ],
      }),
    );
    expect(messages.map(({ role }) => role)).toEqual(['system', 'user']);
    expect(messages[0].content).toContain('Tamil');
    expect(messages[1].content).toContain('1: x = 1');
  });
});

describe('the approach', () => {
  const taught = PROBLEMS.filter(({ ready }) => ready).map(({ slug }) =>
    findProblem(slug)!,
  );
  const reply = (problem: Lesson['problem'], move: Lesson['move']) =>
    buildMessages(lesson({ problem, move }))[0].content;

  it.each(taught)('$slug stays out of prompts that must not reveal it', (p) => {
    for (const move of MOVES) {
      const leaked = giveaways(reply(p, move), {
        problem: p,
        move,
        hasIdea: false,
        learnerSaid: [],
      });
      expect(leaked, move).toEqual([]);
    }
  });

  it('may be named once the learner has', () => {
    const context = { problem: twoSum, move: 'hint', hasIdea: false } as const;
    const text = 'உங்க Hashmap idea நல்லா இருக்கு';
    expect(giveaways(text, { ...context, learnerSaid: [] })).toEqual(['hash']);
    expect(
      giveaways(text, { ...context, learnerSaid: ['a hashmap?'] }),
    ).toEqual([]);
    expect(
      giveaways(text, { ...context, hasIdea: true, learnerSaid: [] }),
    ).toEqual([]);
  });
});
