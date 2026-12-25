import { Schema, type HydratedDocument } from 'mongoose';
import { VERDICTS, type Verdict } from '../sarvam/prism.js';
import { LANGUAGE_CODES, type LanguageCode } from '../languages/languages.js';

export interface Turn {
  role: 'learner' | 'tutor';
  text: string;
  language: LanguageCode;
  /** Code the learner sent with the turn. */
  code?: string;
  /** How Prism judged a learner's turn. Added after the tutor has replied. */
  verdict?: Verdict;
  /** English subtitle, added the first time it is asked for. */
  english?: string;
  /** Milliseconds, on tutor turns, to measure against the latency targets. */
  timings?: { llm: number };
  at: Date;
}

export interface Session {
  /** A random UUID. Knowing it is what gives access to the session. */
  _id: string;
  /** The language last used, which follows the learner when they switch. */
  language: LanguageCode;
  turns: Turn[];
  startedAt: Date;
}

export type SessionDocument = HydratedDocument<Session>;

const turnSchema = new Schema<Turn>(
  {
    role: { type: String, enum: ['learner', 'tutor'], required: true },
    text: { type: String, required: true },
    language: { type: String, enum: LANGUAGE_CODES, required: true },
    code: String,
    verdict: { type: String, enum: Object.keys(VERDICTS) },
    english: String,
    timings: { type: new Schema({ llm: Number }, { _id: false }) },
    at: { type: Date, required: true },
  },
  { _id: false },
);

export const SESSION_MODEL = 'Session';

export const sessionSchema = new Schema<Session>({
  _id: { type: String, required: true },
  language: { type: String, enum: LANGUAGE_CODES, required: true },
  turns: { type: [turnSchema], required: true },
  startedAt: { type: Date, required: true },
});
