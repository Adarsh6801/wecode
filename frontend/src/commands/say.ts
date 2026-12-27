import type { LanguageCode } from "@/lib/languages";
import { learnerId } from "@/lib/learner";
import type { Screen } from "./commands";

type Phrase =
  | "problem_opened"
  | "language_chosen"
  | "language_changed"
  | "not_understood"
  | "confirm_end"
  | "which_one"
  | `help_${Screen}`;

const path = (what: string, language: LanguageCode) =>
  `/api/say/${what}?language=${language}`;

/** Paths to what the app itself says. The backend has the words. */
export const say = {
  phrase: (name: Phrase, language: LanguageCode) =>
    path(`phrase/${name}`, language),
  /** The language's own name, in its own voice. */
  language: (language: LanguageCode) => `/api/say/language/${language}`,
  title: (slug: string, language: LanguageCode) =>
    path(`title/${slug}`, language),
  statement: (slug: string, language: LanguageCode) =>
    path(`statement/${slug}`, language),
  week: (week: number, language: LanguageCode) =>
    path(`week/${week}`, language),
  progress: (language: LanguageCode) => {
    const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
    return `${path(`progress/${learnerId()}`, language)}&timeZone=${encodeURIComponent(timeZone)}`;
  },
  score: (sessionId: string, language: LanguageCode) =>
    path(`score/${sessionId}`, language),
  timeLeft: (sessionId: string, language: LanguageCode) =>
    path(`time-left/${sessionId}`, language),
};
