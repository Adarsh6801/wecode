import type { LanguageCode } from "./languages";
import type { Command, Screen } from "@/commands/commands";
import { learnerId } from "./learner";
import type { Trace } from "@/trace/trace";
import type {
  LearnerProgress,
  Mode,
  Problem,
  ProblemDetails,
} from "./problems";

export const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export type Verdict = "on_track" | "partly" | "off_track" | "not_an_answer";

export interface Turn {
  /** The turn's place in the session. Unknown until the backend has saved it. */
  index?: number;
  role: "learner" | "tutor";
  text: string;
  language: LanguageCode;
  code?: string;
  /** Paths to the spoken reply, a sentence each, to play in order. */
  audio: string[];
  /** Never sent in an interview. */
  verdict?: Verdict;
  /** Filled in after the turn appears. */
  english?: string;
}

/** The array on screen, which the learner changes by talking. */
export interface Board {
  name: string;
  /** A value keeps its id when it moves. */
  cells: { id: number; value: string }[];
  /** How many more values there are than are shown. */
  hidden: number;
  pointers: { name: string; index: number }[];
  marked: number[];
}

/** Out of 5 each. Null when the session ended before reaching it. */
export interface Score {
  overall: number | null;
  rubric: Record<
    "approach" | "complexity" | "communication" | "code",
    number | null
  >;
}

/** What to remember from a lesson. */
export interface LessonNotes {
  language: LanguageCode;
  /** `english` is the original, when the text was translated. */
  parts: { heading: string; text: string; english?: string }[];
}

export type TurnResult =
  | {
      learner: Turn;
      tutor: Turn;
      board?: Board;
      ended: boolean;
      /** Sent when the session ends. */
      score?: Score;
    }
  /** They were talking to the app, so there is no turn. */
  | { commands: Command[] };

export interface SessionStart {
  problemSlug: string;
  mode: Mode;
  language: LanguageCode;
  /** Answered by tapping, without a microphone, and left out of progress. */
  demo?: boolean;
}

export class ApiError extends Error {
  constructor(readonly code: string | undefined) {
    super(code ?? "request_failed");
  }
}

/** Reasons that trying again right away won't help. */
export const LIMITS = {
  out_of_credits: "The demo is paused: its Sarvam credits have run out.",
  visitor_limit:
    "You’ve used WeCode a lot this hour. Take a short break and try again.",
  daily_limit:
    "WeCode has reached its limit for today. It opens again at midnight, India time.",
};

export type Limit = keyof typeof LIMITS;

const asLimit = (code?: string) =>
  code !== undefined && code in LIMITS ? (code as Limit) : undefined;

/** The limit that made a request fail, if one did. */
export const limitOf = (error: unknown) =>
  asLimit(error instanceof ApiError ? error.code : undefined);

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(API_URL + path, {
    ...init,
    signal: AbortSignal.timeout(45_000),
  });
  if (!response.ok) {
    const error = (await response.json().catch(() => ({}))) as {
      code?: string;
    };
    throw new ApiError(error.code);
  }
  return (await response.json()) as T;
}

const post = <T>(path: string, body: object) =>
  request<T>(path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

export const api = {
  health: () => request<{ status: string }>("/api/health"),
  problems: () => request<{ problems: Problem[] }>("/api/problems"),
  problem: (slug: string, language: LanguageCode) =>
    request<ProblemDetails>(`/api/problems/${slug}?language=${language}`),
  createSession: ({ demo, ...options }: SessionStart) =>
    post<{ sessionId: string; tutor: Turn; secondsLeft?: number }>(
      "/api/sessions",
      { ...options, learnerId: demo ? undefined : learnerId() },
    ),
  progress: () => {
    const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
    return request<LearnerProgress>(
      `/api/learners/${learnerId()}/progress?timeZone=${encodeURIComponent(timeZone)}`,
    );
  },
  addTurn: (
    sessionId: string,
    turn: { text: string; language?: string; code?: string },
  ) => post<TurnResult>(`/api/sessions/${sessionId}/turns`, turn),
  /** Asks the tutor to wrap up. */
  finish: (sessionId: string) =>
    post<{ tutor: Turn; score: Score }>(
      `/api/sessions/${sessionId}/finish`,
      {},
    ),
  notes: (sessionId: string) =>
    request<LessonNotes>(`/api/sessions/${sessionId}/notes`),
  english: (sessionId: string, turn: number) =>
    request<{ english: string }>(
      `/api/sessions/${sessionId}/turns/${turn}/english`,
    ),
  /** One spoken sentence for each step, or none if that failed. */
  trace: (
    sessionId: string,
    trace: Trace & { code: string; language: string },
  ) =>
    post<{ steps: { text: string; audio: string }[] }>(
      `/api/sessions/${sessionId}/trace`,
      trace,
    ),
  /** What the learner wants the app to do. None when nothing fits. */
  readCommands: (text: string, screen: Screen) =>
    post<{ commands: Command[] }>("/api/commands", { text, screen }),
  readPhoto: (sessionId: string, photo: Blob) => {
    const body = new FormData();
    body.set("photo", photo, "code.jpg");
    return request<{ code: string }>(`/api/sessions/${sessionId}/photo`, {
      method: "POST",
      body,
    });
  },
};

export type Api = typeof api;
