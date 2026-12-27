import { callSarvam, SarvamError, type SarvamOptions } from './http.js';

export const VERDICTS = [
  'on_track',
  'partly',
  'off_track',
  'not_an_answer',
] as const;

export type Verdict = (typeof VERDICTS)[number];

export type Wants = 'answer' | 'hint' | 'solution' | 'finish' | 'other';

export interface Attempt {
  problem: {
    statement: string;
    idea: string;
    complexity: string;
    mistakes: string[];
  };
  /** What the tutor asked. */
  question: string;
  /** What the learner said before that, for ideas given in pieces. */
  earlier: string[];
  text: string;
  code?: string;
}

export interface Judgement {
  /** Undefined when Prism isn't sure. */
  verdict?: Verdict;
  /** The learner explained an efficient approach in their own words. */
  idea: boolean;
  /** The learner gave its time complexity correctly. */
  complexity: boolean;
  wants: Wants;
}

/** Below these, Prism is guessing, and a wrong label is worse than none. */
const MIN_CONFIDENCE = 0.5;
/** Ending a session by mistake is worse than asking once more. */
const MIN_FINISH_CONFIDENCE = 0.7;

const VERDICT = {
  type: 'choice',
  instructions: "Judge the learner's last message.",
  criteria: {
    on_track:
      "The approach is correct and about as efficient as the expected one, even if it is a different approach, or it correctly answers the tutor's question",
    partly:
      'The approach works but is slower than expected, or is incomplete or vague, or has a small mistake',
    off_track: 'The approach would give wrong results, or the answer is wrong',
    not_an_answer:
      'No approach or answer is given: the learner greets, asks something, asks for help, or talks about something else',
  } satisfies Record<Verdict, string>,
};

const CODE_VERDICT = {
  type: 'choice',
  instructions: "Judge the learner's Python code for this problem.",
  criteria: {
    on_track: 'The code gives correct results for every input and is efficient',
    partly: 'The code gives correct results but is slower than it needs to be',
    off_track: 'The code has a bug, a syntax error, or returns wrong results',
    not_an_answer: 'This is not code, or it is unrelated',
  } satisfies Record<Verdict, string>,
};

const IDEA = {
  type: 'noul',
  instructions:
    'Does the learner themselves explain an approach that solves the problem correctly and about as efficiently as the expected approach?',
  criteria: {
    true: 'The key step is explained in the learner’s own words and the approach is efficient',
    false:
      'Only a data structure is named, or the approach is slower, wrong or missing',
  },
};

const COMPLEXITY = {
  type: 'noul',
  instructions:
    'Does the learner correctly state the time complexity of an efficient approach?',
  criteria: {
    true: 'The learner says it, for example O(n), linear or one pass, and it is correct',
    false: 'The learner does not say it, or it is wrong',
  },
};

const WANTS = {
  type: 'choice',
  instructions: 'What does the learner want in the last message?',
  criteria: {
    answer: 'To answer or explain their thinking',
    hint: 'A hint or some help',
    solution: 'To be told the full answer',
    finish:
      'To stop learning and leave now, in any language, such as "enough", "let us stop", "മതി", "மதி", "போதும்" or "बस"',
    other:
      'Something else, such as a question about the problem or an unrelated topic',
  } satisfies Record<Wants, string>,
};

const CLARITY = {
  type: 'score',
  instructions:
    'How clearly does the learner explain their thinking out loud? Judge only how well a listener could follow it, not whether it is right. Mixing languages is normal, and so are small speech recognition mistakes.',
  criteria: [
    'Only single words, or nothing that explains their thinking',
    'Hard to follow: the steps or the reasons are missing',
    'The main point can be understood, with gaps',
    'Clear: the steps come in order and make sense',
    'Very clear: the steps and the reasons for them are both explained',
  ],
};

interface Choice<T extends string> {
  choice: T;
  confidence: number;
}

interface Answers {
  verdict?: Choice<Verdict>;
  idea?: { noul: number };
  complexity?: { noul: number };
  wants?: Choice<Wants>;
}

/** Judges answers with Sarvam Prism, which picks options and never writes. */
export class Prism {
  constructor(private readonly options: SarvamOptions) {}

  /** Rates from 1 to 5 how clearly the learner explained their thinking. */
  async rateClarity(statement: string, said: string[]): Promise<number> {
    const { answers } = await callSarvam<{
      answers: { clarity?: { score: number } };
    }>(this.options, '/v2/systemone', {
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        model: 'sarvam-prism',
        state: [
          `Problem: ${statement}`,
          ...said.map((text) => `Learner: ${text}`),
        ].join('\n'),
        questions: { clarity: CLARITY },
      }),
      timeoutMs: 3_000,
    });
    // Levels are numbered from 0.
    const level = answers.clarity?.score;
    if (level === undefined || !Number.isFinite(level)) {
      throw new SarvamError('/v2/systemone returned no score');
    }
    return Math.min(5, Math.max(1, Math.round(level) + 1));
  }

  async judge(attempt: Attempt): Promise<Judgement> {
    const { code } = attempt;
    const { answers } = await callSarvam<{ answers: Answers }>(
      this.options,
      '/v2/systemone',
      {
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          model: 'sarvam-prism',
          state: describe(attempt),
          questions: code
            ? { verdict: CODE_VERDICT }
            : {
                verdict: VERDICT,
                idea: IDEA,
                complexity: COMPLEXITY,
                wants: WANTS,
              },
        }),
        // The tutor waits for this, and can carry on without it.
        timeoutMs: 3_000,
      },
    );
    const { verdict, wants } = answers;
    if (!verdict) throw new SarvamError('/v2/systemone returned no verdict');
    const idea = (answers.idea?.noul ?? 0) > 0.5;
    const complexity = (answers.complexity?.noul ?? 0) > 0.5;
    const sure = verdict.confidence >= MIN_CONFIDENCE;
    return {
      verdict: sure ? verdict.choice : undefined,
      idea,
      complexity,
      wants:
        !wants ||
        (wants.choice === 'finish' && wants.confidence < MIN_FINISH_CONFIDENCE)
          ? 'answer'
          : wants.choice,
    };
  }
}

function describe({ problem, question, earlier, text, code }: Attempt): string {
  const lines = [
    `Problem: ${problem.statement}`,
    `Expected approach: ${problem.idea}`,
    `Expected time complexity: ${problem.complexity}`,
    `Weaker or wrong answers: ${problem.mistakes.join('; ')}`,
    '',
  ];
  if (code) return [...lines, `Learner's code:\n${code}`].join('\n');
  lines.push(...earlier.map((said) => `Learner, earlier: ${said}`));
  return [...lines, `Tutor: ${question}`, `Learner: ${text}`].join('\n');
}
