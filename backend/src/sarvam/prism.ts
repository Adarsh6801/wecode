import { callSarvam, SarvamError, type SarvamOptions } from './http.js';

export const VERDICTS = {
  on_track:
    'The idea or code is correct and efficient, or it correctly answers the question',
  partly:
    'The idea or code works but is inefficient or incomplete, or has a small mistake',
  off_track: 'The idea or code is wrong, or the learner is confused',
  not_an_answer:
    'The learner greets, asks a question, asks for help, or talks about something else',
} as const;

export type Verdict = keyof typeof VERDICTS;

/** Below this, Prism is guessing, and a wrong label is worse than none. */
const MIN_CONFIDENCE = 0.5;

/** Judges answers with Sarvam Prism, which picks an option and never writes. */
export class Prism {
  constructor(private readonly options: SarvamOptions) {}

  /** Returns undefined when Prism isn't sure. */
  async judge(question: string, answer: string): Promise<Verdict | undefined> {
    const { answers } = await callSarvam<{
      answers: { verdict?: { choice: Verdict; confidence: number } };
    }>(this.options, '/v2/systemone', {
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        model: 'sarvam-prism',
        state: `Tutor: ${question}\nLearner: ${answer}`,
        questions: {
          verdict: {
            type: 'choice',
            instructions:
              "Judge the learner's message as an answer to the tutor's question about Python or algorithms.",
            criteria: VERDICTS,
          },
        },
      }),
      timeoutMs: 8_000,
    });
    const { verdict } = answers;
    if (!verdict) throw new SarvamError('/v2/systemone returned no verdict');
    return verdict.confidence >= MIN_CONFIDENCE ? verdict.choice : undefined;
  }
}
