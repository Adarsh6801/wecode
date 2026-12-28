import { z } from 'zod';
import { callSarvam, type SarvamOptions } from './http.js';

const reading = z.object({
  actions: z
    .array(
      z.object({
        do: z.enum([
          'show_array',
          'move_pointer',
          'swap',
          'highlight',
          'clear',
        ]),
        name: z.string().trim().min(1).max(12).nullable().catch(null),
        values: z.array(z.string()).max(100).nullable(),
        indexes: z.array(z.number().int()).max(12).nullable(),
      }),
    )
    .max(8),
  only_commands: z.boolean(),
});

export type BoardAction = z.infer<typeof reading>['actions'][number];

export interface BoardReading {
  actions: BoardAction[];
  /** Nothing was said besides the commands, so there is no answer to judge. */
  onlyCommands: boolean;
}

const INSTRUCTIONS = `You control a whiteboard in a coding lesson. It shows one array with pointers under its cells. Read what the learner says, in any Indian language mixed with English, and list the whiteboard commands in it, in order.
Commands:
- show_array: they give the values of an array to work with. name is its name ("nums" if they give none), values are the values in order, as digits even if they said number words.
- move_pointer: they put a named pointer such as i, j, left or right at a position. name is the pointer, indexes has the one position. For "next" or "one step", count from where the pointer is now.
- swap: they ask to swap two positions. indexes has both.
- highlight: they ask to mark or point out positions. indexes has them.
- clear: they ask to clear or remove the array from the whiteboard.
Explaining an idea, asking for help, answering a question or wanting to stop the lesson is not a command: then actions is empty. Never invent values or positions they did not say.
only_commands is true when nothing is left to answer besides the commands.
Reply with JSON: {"actions":[{"do","name","values","indexes"}],"only_commands"}. Unused fields are null.
Examples:
"nums 3, 2, 4" → {"actions":[{"do":"show_array","name":"nums","values":["3","2","4"],"indexes":null}],"only_commands":true}
"i-ஐ next index-க்கு move பண்ணு", with i at 0 → {"actions":[{"do":"move_pointer","name":"i","values":null,"indexes":[1]}],"only_commands":true}
"j-ஐ index 1-ல வை, அப்புறம் hashmap-ல பார்ப்பேன்" → {"actions":[{"do":"move_pointer","name":"j","values":null,"indexes":[1]}],"only_commands":false}
"I will move left and right inwards and swap them" → {"actions":[],"only_commands":false}
"மதி, நிறுத்தலாம்" → {"actions":[],"only_commands":false}`;

/**
 * Whether an empty whiteboard could be meant: two numbers, a list of things, or
 * a word for an array or a place in it. It saves a call for most answers.
 */
export const mayStartBoard = (text: string): boolean =>
  /\p{N}\P{N}+\p{N}|,.+,|array|nums|\barr\b|index|pointer|swap|board|அரே|അറേ|ऐरे|अरे/isu.test(
    text,
  );

/** Finds whiteboard commands in what the learner said, with Sarvam 105B. */
export class BoardReader {
  constructor(private readonly options: SarvamOptions) {}

  async read(
    text: string,
    { board, example }: { board?: string; example: string },
  ): Promise<BoardReading> {
    const { choices } = await callSarvam<{
      choices: { message: { content: string } }[];
    }>(this.options, '/v2/chat/completions', {
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        model: 'sarvam-105b-conversations',
        messages: [
          {
            role: 'system',
            content: `${INSTRUCTIONS}\nOn the whiteboard now: ${board ?? 'nothing'}.\nThe problem's example: ${example}`,
          },
          { role: 'user', content: text },
        ],
        temperature: 0,
        max_tokens: 500,
        response_format: {
          type: 'json_schema',
          json_schema: { name: 'whiteboard', strict: true, schema: SCHEMA },
        },
      }),
      // The tutor waits for this, and can carry on without it.
      timeoutMs: 3_000,
      optional: true,
    });
    const found = reading.parse(JSON.parse(choices[0].message.content));
    return {
      actions: found.actions,
      onlyCommands: found.actions.length > 0 && found.only_commands,
    };
  }
}

const nullable = (items: object) => ({ type: ['array', 'null'], items });
const SCHEMA = {
  type: 'object',
  properties: {
    actions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          do: {
            type: 'string',
            enum: ['show_array', 'move_pointer', 'swap', 'highlight', 'clear'],
          },
          name: { type: ['string', 'null'] },
          values: nullable({ type: 'string' }),
          indexes: nullable({ type: 'integer' }),
        },
        required: ['do', 'name', 'values', 'indexes'],
        additionalProperties: false,
      },
    },
    only_commands: { type: 'boolean' },
  },
  required: ['actions', 'only_commands'],
  additionalProperties: false,
};
