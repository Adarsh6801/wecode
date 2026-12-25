import type { LanguageCode } from "./languages";

export const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export interface Turn {
  role: "learner" | "tutor";
  text: string;
  language: LanguageCode;
  /** Paths to the spoken reply, a sentence each, to play in order. */
  audio: string[];
}

export class ApiError extends Error {
  constructor(readonly code: string | undefined) {
    super(code ?? "request_failed");
  }
}

async function post<T>(path: string, body: object): Promise<T> {
  const response = await fetch(API_URL + path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) {
    const error = (await response.json().catch(() => ({}))) as {
      code?: string;
    };
    throw new ApiError(error.code);
  }
  return (await response.json()) as T;
}

export const api = {
  createSession: (language: LanguageCode) =>
    post<{ sessionId: string; tutor: Turn }>("/api/sessions", { language }),
  addTurn: (sessionId: string, text: string, language?: string) =>
    post<{ learner: Turn; tutor: Turn }>(`/api/sessions/${sessionId}/turns`, {
      text,
      language,
    }),
};

export type Api = typeof api;
