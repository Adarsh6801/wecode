import { z } from 'zod';
import {
  LANGUAGE_CODES,
  LANGUAGES,
  type LanguageCode,
} from '../languages/languages.js';
import { PROBLEM_LIST } from '../problems/problem-list.js';
import { callSarvam, type SarvamOptions } from './http.js';

/** What the learner can ask the app to do, as told to the model. */
const COMMANDS = {
  go_home: 'go to the home screen',
  go_back: 'go back to the screen before',
  help: 'ask what they can say here',
  repeat: 'hear the last thing the app or tutor said again',
  slower: 'make the voice speak slower',
  faster: 'make the voice speak faster',
  mute: 'stop the app from listening',
  set_language: 'use another language. value is its code',
  read_languages: 'hear the list of languages',
  continue: 'continue, go on, or pick up the last problem',
  open_week: 'open or show a week. value is its number',
  open_problem:
    'open, find or show one problem. value is its title from the list. If two titles fit equally well, give both with | between them',
  start_problem:
    'start, solve or practise one named problem right now. value as in open_problem',
  search: 'look for problems on a topic. value has the words, in English',
  filter:
    'show only easy, medium or hard problems. value is Easy, Medium, Hard or All',
  practise_weak:
    'practise again what they scored low on or are weak at, with no problem named',
  daily_problem: "open the problem of the day, or today's problem",
  read_progress: 'hear their streak, progress or how much they have solved',
  start: 'start or begin the session',
  practice_mode: 'choose practice mode',
  interview_mode: 'choose a mock interview',
  read_problem: 'have the problem read out',
  show_code: 'open the place where they write or photograph code',
  check_code: 'have the tutor check the code they entered',
  trace: 'run their code step by step, or trace it',
  time_left: 'hear how much time is left',
  end_session: 'end, stop or leave the session',
  next_step: 'go to the next step',
  previous_step: 'go to the step before',
  restart: 'go through the steps again from the start',
  close: 'close this',
  yes: 'agree',
  no: 'refuse, cancel, or keep going',
  read_score: 'hear their score',
  practise_again: 'practise this problem again',
  next_problem: 'go to the next problem',
  read_conversation: 'read the conversation again',
  first: 'choose the first one, or number one',
  second: 'choose the second one, or number two',
} as const;

export type CommandName = keyof typeof COMMANDS;

const ANYWHERE = [
  'help',
  'repeat',
  'slower',
  'faster',
  'mute',
  'close',
] as const;
const MOVING = [
  'go_home',
  'go_back',
  'set_language',
  'open_problem',
  'start_problem',
] as const;

/** Only what makes sense on a screen, so the model can't do anything else. */
export const SCREENS = {
  language: [...ANYWHERE, 'set_language', 'read_languages', 'continue'],
  home: [
    ...ANYWHERE,
    ...MOVING,
    'continue',
    'open_week',
    'search',
    'filter',
    'practise_weak',
    'daily_problem',
    'read_progress',
    'interview_mode',
  ],
  problem: [
    ...ANYWHERE,
    ...MOVING,
    'start',
    'practice_mode',
    'interview_mode',
    'read_problem',
  ],
  session: [
    ...ANYWHERE,
    'go_home',
    'set_language',
    'show_code',
    'trace',
    'time_left',
    'end_session',
  ],
  code: [...ANYWHERE, 'check_code'],
  trace: [...ANYWHERE, 'next_step', 'previous_step', 'restart'],
  end: ['yes', 'no', 'repeat', 'help', 'mute'],
  choice: ['first', 'second', 'no', 'repeat', 'help', 'mute'],
  summary: [
    ...ANYWHERE,
    ...MOVING,
    'read_score',
    'practise_again',
    'next_problem',
    'read_conversation',
    'trace',
  ],
} as const satisfies Record<string, readonly CommandName[]>;

export type Screen = keyof typeof SCREENS;
export const SCREEN_NAMES = Object.keys(SCREENS) as [Screen, ...Screen[]];

export interface Command {
  do: CommandName;
  week?: number;
  /** Slugs. Two when it isn't clear which one they meant. */
  problems?: string[];
  language?: LanguageCode;
  difficulty?: 'Easy' | 'Medium' | 'Hard';
  query?: string;
}

const reading = z.object({
  commands: z
    .array(z.object({ do: z.string(), value: z.string().trim().nullable() }))
    .max(6),
});

const EXAMPLES: Partial<Record<Screen, string>> = {
  home: `"Week 6 open பண்ணு" → {"commands":[{"do":"open_week","value":"6"}]}
"week one open pannu, Two Sum start pannu" → {"commands":[{"do":"open_week","value":"1"},{"do":"start_problem","value":"Two Sum"}]}
"coin change தேடு" → {"commands":[{"do":"open_problem","value":"Coin Change"}]}
"open the island one" → {"commands":[{"do":"open_problem","value":"Number of Islands|Max Area of Island"}]}
"graph problems காட்டு" → {"commands":[{"do":"search","value":"graphs"}]}
"only hard ones" → {"commands":[{"do":"filter","value":"Hard"}]}`,
  session: `"code காட்டு" → {"commands":[{"do":"show_code","value":null}]}
"code cut" (காட்டு, misheard) → {"commands":[{"do":"show_code","value":null}]}
"എത്ര time ബാക്കി ഉണ്ട്" → {"commands":[{"do":"time_left","value":null}]}
"மலையாளத்துல பேசு" → {"commands":[{"do":"set_language","value":"ml-IN"}]}
"ரெண்டு loop போட்டு check பண்ணுவேன்" → {"commands":[]}
"swap 0 and 2" → {"commands":[]}
"start from the first index" → {"commands":[]}
"ஒரு hint குடு" → {"commands":[]}
"problem மறுபடியும் சொல்லு" → {"commands":[]}`,
};

/** Turns speech into commands for the app, with Sarvam 105B. */
export class CommandReader {
  constructor(private readonly options: SarvamOptions) {}

  /** Finds none when nothing on this screen fits what was said. */
  async read(text: string, screen: Screen): Promise<Command[]> {
    const allowed: readonly CommandName[] = SCREENS[screen];
    const { choices } = await callSarvam<{
      choices: { message: { content: string } }[];
    }>(this.options, '/v2/chat/completions', {
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        model: 'sarvam-105b-conversations',
        messages: [
          { role: 'system', content: instructions(screen, allowed) },
          { role: 'user', content: text },
        ],
        temperature: 0,
        max_tokens: 200,
        response_format: {
          type: 'json_schema',
          json_schema: {
            name: 'app_commands',
            strict: true,
            schema: schema(allowed),
          },
        },
      }),
      // The learner waits for this, and can say it again.
      timeoutMs: 3_000,
      optional: true,
    });
    return parse(choices[0].message.content).flatMap(
      ({ do: said, value }): Command[] => {
        const name = allowed.find((each) => each === said);
        const command = name && toCommand(name, value ?? '');
        return command ? [command] : [];
      },
    );
  }
}

/** A reply that got cut off is no command, so the app asks them to say it again. */
function parse(reply: string): z.infer<typeof reading>['commands'] {
  try {
    return reading.parse(JSON.parse(reply)).commands;
  } catch {
    return [];
  }
}

/** Undefined when the detail a command needs is missing or made up. */
function toCommand(name: CommandName, value: string): Command | undefined {
  switch (name) {
    case 'open_week': {
      const week = Number(value);
      return Number.isInteger(week) && week >= 1 && week <= 12
        ? { do: name, week }
        : undefined;
    }
    case 'open_problem':
    case 'start_problem': {
      const problems = value.split('|').flatMap(toSlug).slice(0, 2);
      return problems.length > 0 ? { do: name, problems } : undefined;
    }
    case 'set_language': {
      const language = LANGUAGE_CODES.find((code) => code === value);
      return language && { do: name, language };
    }
    case 'filter': {
      const difficulty = DIFFICULTIES.find((each) => each === value);
      return { do: name, difficulty };
    }
    case 'search':
      return value ? { do: name, query: value.slice(0, 60) } : undefined;
    default:
      return { do: name };
  }
}

const DIFFICULTIES = ['Easy', 'Medium', 'Hard'] as const;

function toSlug(title: string): string[] {
  const wanted = title.trim().toLowerCase();
  const problem = PROBLEM_LIST.find(
    (listed) => listed.title.toLowerCase() === wanted,
  );
  return problem ? [problem.slug] : [];
}

function instructions(screen: Screen, allowed: readonly CommandName[]): string {
  const lines = [
    'You turn what a learner says to a coding app into commands for it. They speak any Indian language mixed with English, and the words come from speech recognition, so allow for small mistakes.',
    screen === 'session'
      ? 'They are in a lesson, talking with a tutor. Almost everything they say is for the tutor: ideas, answers, questions, asking for a hint or the answer, and changing the array on the whiteboard. For all of that, commands is empty. Only when they clearly tell the app itself to do something is it a command.'
      : `They are on the ${screen} screen. If nothing below fits what they said, commands is empty. Never guess.`,
    'The only commands, in the order they said them:',
    ...allowed.map((name) => `- ${name}: ${COMMANDS[name]}`),
  ];
  if (allowed.includes('set_language')) {
    const codes = LANGUAGE_CODES.map(
      (code) => `${LANGUAGES[code].name} ${code}`,
    );
    lines.push(`Languages: ${codes.join(', ')}.`);
  }
  if (allowed.includes('open_problem')) {
    const titles = PROBLEM_LIST.map(({ title }) => title);
    lines.push(
      `Problems: ${titles.join('; ')}.`,
      'Titles are often misheard as words that sound alike, in any script. Match by sound first: "to some", "too sum" and "டூ சம்" are Two Sum, and "three some" is 3Sum. Only choose a title with other words in it if they said those words. When what they said fits two titles equally well, always give both.',
    );
  }
  const example = `"help" → {"commands":[{"do":"help","value":null}]}
"nice weather today" → {"commands":[]}`;
  lines.push(
    'Reply with JSON on one line, as in these examples. value is null where none is described.',
    `Examples:\n${EXAMPLES[screen] ?? example}`,
  );
  return lines.join('\n');
}

const schema = (allowed: readonly CommandName[]) => ({
  type: 'object',
  properties: {
    commands: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          do: { type: 'string', enum: allowed },
          value: { type: ['string', 'null'] },
        },
        required: ['do', 'value'],
        additionalProperties: false,
      },
    },
  },
  required: ['commands'],
  additionalProperties: false,
});
