export interface SarvamOptions {
  apiKey: string;
  baseUrl: string;
}

export class SarvamError extends Error {
  constructor(
    message: string,
    /** HTTP status, or undefined when no response arrived. */
    readonly status?: number,
    /** How long Sarvam asked to wait, when it said so. */
    readonly retryAfterMs?: number,
  ) {
    super(message);
    this.name = 'SarvamError';
  }

  /** 402 and 4xx mistakes fail the same way again, so only these are retried. */
  get retryable(): boolean {
    return (
      this.status === undefined || [429, 500, 502, 503].includes(this.status)
    );
  }
}

const RETRY_DELAY_MS = 400;

/** For a 429 that doesn't say how long to wait. */
const LIMIT_DELAY_MS = 2_000;
const MAX_LIMIT_DELAY_MS = 6_000;
const LIMIT_RETRIES = 2;

interface SarvamRequest {
  /** Sent with POST. Without one, the request is a GET. */
  body?: BodyInit;
  headers?: Record<string, string>;
  timeoutMs: number;
  /** The app can do without it, so it leaves a busy rate limit to others. */
  optional?: boolean;
}

/**
 * Calls a Sarvam REST endpoint. A failure that may pass is retried once. The
 * whole account shares its calls a minute, so at the limit it waits its turn.
 */
export async function callSarvam<T>(
  options: SarvamOptions,
  path: string,
  init: SarvamRequest,
): Promise<T> {
  let failures = 0;
  let limited = 0;
  for (;;) {
    try {
      return await attempt<T>(options, path, init);
    } catch (error) {
      if (!(error instanceof SarvamError) || !error.retryable) throw error;
      let delay = RETRY_DELAY_MS;
      if (error.status === 429) {
        if (init.optional || ++limited > LIMIT_RETRIES) throw error;
        delay = Math.min(
          error.retryAfterMs ?? LIMIT_DELAY_MS,
          MAX_LIMIT_DELAY_MS,
        );
      } else if (++failures > 1) throw error;
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
}

async function attempt<T>(
  { apiKey, baseUrl }: SarvamOptions,
  path: string,
  init: SarvamRequest,
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(new URL(path, baseUrl), {
      method: init.body ? 'POST' : 'GET',
      headers: { ...init.headers, 'api-subscription-key': apiKey },
      body: init.body,
      signal: AbortSignal.timeout(init.timeoutMs),
    });
  } catch (error) {
    throw new SarvamError(`${path} did not respond: ${String(error)}`);
  }
  if (!response.ok) {
    const detail = (await response.text()).slice(0, 300);
    throw new SarvamError(
      `${path} returned ${response.status}: ${detail}`,
      response.status,
      Number(response.headers.get('retry-after')) * 1000 || undefined,
    );
  }
  return (await response.json()) as T;
}
