import type { LanguageCode } from "./languages";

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
  /** Filled in after the turn appears. */
  english?: string;
  verdict?: Verdict;
}

export class ApiError extends Error {
  constructor(readonly code: string | undefined) {
    super(code ?? "request_failed");
  }
}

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
  createSession: (language: LanguageCode) =>
    post<{ sessionId: string; tutor: Turn }>("/api/sessions", { language }),
  addTurn: (
    sessionId: string,
    turn: { text: string; language?: string; code?: string },
  ) =>
    post<{ learner: Turn; tutor: Turn }>(
      `/api/sessions/${sessionId}/turns`,
      turn,
    ),
  english: (sessionId: string, turn: number) =>
    request<{ english: string }>(
      `/api/sessions/${sessionId}/turns/${turn}/english`,
    ),
  verdict: (sessionId: string, turn: number) =>
    request<{ verdict: Verdict | null }>(
      `/api/sessions/${sessionId}/turns/${turn}/verdict`,
    ),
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
