import { Schema, type HydratedDocument } from 'mongoose';
import { VERDICTS, type Verdict } from '../sarvam/prism.js';
import { MODES, type Mode } from '../problems/problems.js';
import type { Board } from './board.js';
import type { Rubric } from './score.js';
import { MOVES, type Move, type Progress } from './next-move.js';
import { LANGUAGE_CODES, type LanguageCode } from '../languages/languages.js';

export interface Turn {
  role: 'learner' | 'tutor';
  text: string;
  language: LanguageCode;
  /** Code the learner sent with the turn. */
  code?: string;
  /** How Prism judged a learner's turn. */
  verdict?: Verdict;
  /** On tutor turns, why the tutor said this. */
  move?: Move;
  /** English subtitle, added the first time it is asked for. */
  english?: string;
  /** Milliseconds, on tutor turns, to measure against the latency targets. */
  timings?: { judge: number; llm: number };
  at: Date;
}

/** What was said about each step of the learner's code running. */
export interface SpokenTrace {
  id: string;
  language: LanguageCode;
  say: string[];
}

export interface Session {
  /** A random UUID. Knowing it is what gives access to the session. */
  _id: string;
  /** Also a random UUID, kept in the learner's browser. */
  learnerId?: string;
  problemSlug: string;
  mode: Mode;
  progress: Progress;
  /** The language last used, which follows the learner when they switch. */
  language: LanguageCode;
  turns: Turn[];
  /** The array on the learner's screen. */
  board?: Board | null;
  /** The latest few, so their steps can be spoken. */
  traces?: SpokenTrace[];
  startedAt: Date;
  /** Set when the session ends. */
  rubric?: Rubric;
  /** Set once the tutor has wrapped up. No turns are added after that. */
  endedAt?: Date;
}

export type SessionDocument = HydratedDocument<Session>;

const turnSchema = new Schema<Turn>(
  {
    role: { type: String, enum: ['learner', 'tutor'], required: true },
    text: { type: String, required: true },
    language: { type: String, enum: LANGUAGE_CODES, required: true },
    code: String,
    verdict: { type: String, enum: VERDICTS },
    move: { type: String, enum: MOVES },
    english: String,
    timings: {
      type: new Schema({ judge: Number, llm: Number }, { _id: false }),
    },
    at: { type: Date, required: true },
  },
  { _id: false },
);

const progressSchema = new Schema<Progress>(
  {
    idea: Boolean,
    ideaExplained: Boolean,
    complexity: Boolean,
    complexityAsks: Number,
    code: { type: String, enum: ['none', 'tried', 'correct'] },
    codeAsks: Number,
    codeTries: Number,
    misses: Number,
    hints: Number,
    solutionAsks: Number,
  },
  { _id: false },
);

const boardSchema = new Schema<Board>(
  {
    name: String,
    cells: [
      new Schema({ id: Number, value: String }, { _id: false, id: false }),
    ],
    hidden: Number,
    pointers: [new Schema({ name: String, index: Number }, { _id: false })],
    marked: [Number],
  },
  { _id: false },
);

export const SESSION_MODEL = 'Session';

export const sessionSchema = new Schema<Session>({
  _id: { type: String, required: true },
  learnerId: { type: String, index: true },
  problemSlug: { type: String, required: true },
  mode: { type: String, enum: MODES, required: true },
  progress: { type: progressSchema, required: true },
  language: { type: String, enum: LANGUAGE_CODES, required: true },
  turns: { type: [turnSchema], required: true },
  board: { type: boardSchema, default: null },
  traces: [
    new Schema<SpokenTrace>(
      { id: String, language: String, say: [String] },
      { _id: false, id: false },
    ),
  ],
  startedAt: { type: Date, required: true },
  rubric: new Schema<Rubric>(
    {
      approach: Number,
      complexity: Number,
      communication: Number,
      code: Number,
    },
    { _id: false },
  ),
  endedAt: Date,
});
