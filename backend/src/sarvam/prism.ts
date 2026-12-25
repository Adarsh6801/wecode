import { callSarvam, SarvamError, type SarvamOptions } from './http.js';

export const VERDICTS = [
  'on_track',
  'partly',
  'off_track',
  'not_an_answer',
] as const;

export type Verdict = (typeof VERDICTS)[number];

interface Question {
  instructions: string;
  criteria: Record<Verdict, string>;
}

const IDEA: Question = {
  instructions:
    "Judge the learner's message as an answer to the tutor's question about Python or algorithms.",
  criteria: {
    on_track:
      'The idea is correct and efficient, or it correctly answers the question',
    partly:
      'The idea works but is inefficient or incomplete, or has a small mistake',
    off_track: 'The idea is wrong, or the learner is confused',
    not_an_answer:
      'The learner greets, asks a question, asks for help, or talks about something else',
  },
};

const CODE: Question = {
  instructions: "Judge the learner's Python code.",
  criteria: {
    on_track: 'The code gives correct results for every input and is efficient',
    partly: 'The code gives correct results but is slower than it needs to be',
    off_track: 'The code has a bug, a syntax error, or returns wrong results',
    not_an_answer: 'This is not code, or it is unrelated',
  },
};

/** Below this, Prism is guessing, and a wrong label is worse than none. */
const MIN_CONFIDENCE = 0.5;

/** Judges answers with Sarvam Prism, which picks an option and never writes. */
export class Prism {
  constructor(private readonly options: SarvamOptions) {}

  /** Returns undefined when Prism isn't sure. */
  async judge(
    question: string,
    { text, code }: { text: string; code?: string },
  ): Promise<Verdict | undefined> {
    const answer = code ? `Learner's code:\n${code}` : `Learner: ${text}`;
    const { answers } = await callSarvam<{
      answers: { verdict?: { choice: Verdict; confidence: number } };
    }>(this.options, '/v2/systemone', {
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        model: 'sarvam-prism',
        state: `Tutor: ${question}\n${answer}`,
        questions: {
          verdict: { type: 'choice', ...(code ? CODE : IDEA) },
        },
      }),
      timeoutMs: 8_000,
    });
    const { verdict } = answers;
    if (!verdict) throw new SarvamError('/v2/systemone returned no verdict');
    return verdict.confidence >= MIN_CONFIDENCE ? verdict.choice : undefined;
  }
}
