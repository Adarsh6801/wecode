import { z } from 'zod';
import { LANGUAGES, type LanguageCode } from '../languages/languages.js';
import type { ChatMessage } from '../sarvam/chat.js';

const text = (max: number) => z.string().max(max);

/**
 * What the learner's code did, line by line. The browser runs the code, where
 * it can't touch this server, and sends what happened to be put into words.
 */
export const traceRequest = z.object({
  language: z.string().max(10).optional(),
  code: z.string().trim().min(1).max(4000),
  steps: z
    .array(
      z.object({
        line: z.number().int().min(1).max(1000),
        /** Variables that changed, with their new values. */
        changes: z
          .record(text(60), text(80))
          .refine((changes) => Object.keys(changes).length <= 12),
        returned: text(80).nullable(),
        /** The array shown with the step, and where its pointers are. */
        board: z
          .object({
            name: text(60),
            values: z.array(text(200)).max(12),
            pointers: z.record(text(60), z.number().int().min(0).max(11)),
          })
          .nullish(),
      }),
    )
    .max(9),
  problem: z
    .object({
      kind: z.enum(['syntax', 'error', 'endless']),
      line: z.number().int().min(1).max(1000).nullish(),
      message: text(200).nullish(),
    })
    .nullable(),
});

export type TraceRequest = z.infer<typeof traceRequest>;

/** The facts of each moment to explain: every step, then any problem. */
export function traceFacts({ code, steps, problem }: TraceRequest): string[] {
  const lines = code.split('\n');
  const source = (line: number) => (lines[line - 1] ?? '').trim();
  const facts = steps.map(({ line, changes, returned, board }) => {
    const changed = Object.entries(changes).map(([name, value]) => {
      // Without the value it points at, the model makes one up.
      const at = board?.values[board.pointers[name]];
      const place = at === undefined ? '' : `, where ${board?.name} has ${at}`;
      return `${name} is now ${value}${place}`;
    });
    if (returned !== null) changed.push(`it returns ${returned}`);
    return `line ${line}, \`${source(line)}\`: ${changed.join(', ')}`;
  });
  if (problem) facts.push(problemFact(problem, source));
  return facts;
}

function problemFact(
  { kind, line, message }: NonNullable<TraceRequest['problem']>,
  source: (line: number) => string,
): string {
  if (kind === 'endless') {
    return 'the code was stopped here, because it kept running and may never end';
  }
  const place = line ? `line ${line}, \`${source(line)}\`` : 'the code';
  return kind === 'syntax'
    ? `Python can't read ${place}: ${message}`
    : `${place} stops with an error: ${message}`;
}

export function traceMessages(
  facts: string[],
  title: string,
  example: string,
  language: LanguageCode,
): ChatMessage[] {
  const { name } = LANGUAGES[language];
  return [
    {
      role: 'system',
      content: [
        `You are a patient Python tutor in India. The learner watches their own code for "${title}" run on an example, one step at a time.`,
        `You get ${facts.length} numbered facts about what really happened. For each one, write what to say aloud: one short, natural sentence of at most 20 words that says what the line did and why it matters.`,
        'The line is highlighted on their screen and the values are listed, so never read out the code or the line number. Say what it means for the problem, for example: "i is 0, so we look at the first number, 3" or "we remember that 3 was at position 0".',
        "Use only the values in the facts. If the code is wrong, say what it did without giving the fix. No markdown, and don't read out symbols such as brackets.",
        language === 'en-IN'
          ? 'Write in simple English.'
          : `Write in ${name}, in ${name} script, the way people speak it every day, keeping technical words and variable names in English.`,
        `Reply with JSON: {"say": [...]} with exactly ${facts.length} sentences, in order.`,
      ].join('\n'),
    },
    {
      role: 'user',
      content: `The example: ${example}\n${facts.map((fact, index) => `${index + 1}. ${fact}`).join('\n')}`,
    },
  ];
}
