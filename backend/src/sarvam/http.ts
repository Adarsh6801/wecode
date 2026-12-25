export interface SarvamOptions {
  apiKey: string;
  baseUrl: string;
}

export class SarvamError extends Error {
  constructor(
    message: string,
    /** HTTP status, or undefined when no response arrived. */
    readonly status?: number,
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

interface SarvamRequest {
  /** Sent with POST. Without one, the request is a GET. */
  body?: BodyInit;
  headers?: Record<string, string>;
  timeoutMs: number;
}

/** Calls a Sarvam REST endpoint, retrying once when the failure may pass. */
export async function callSarvam<T>(
  options: SarvamOptions,
  path: string,
  init: SarvamRequest,
): Promise<T> {
  try {
    return await attempt<T>(options, path, init);
  } catch (error) {
    if (!(error instanceof SarvamError) || !error.retryable) throw error;
    await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
    return attempt<T>(options, path, init);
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
    );
  }
  return (await response.json()) as T;
}
