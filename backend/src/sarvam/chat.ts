import { z } from 'zod';
import { callSarvam, SarvamError, type SarvamOptions } from './http.js';

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface Completion {
  choices: { message: { content: string | null } }[];
}

const sentences = z.object({
  say: z.array(z.string().trim().min(1).max(400)),
});
const SENTENCES = {
  type: 'object',
  properties: { say: { type: 'array', items: { type: 'string' } } },
  required: ['say'],
  additionalProperties: false,
};

/** Replies from Sarvam 105B, on the variant tuned for spoken conversation. */
export class SarvamChat {
  constructor(private readonly options: SarvamOptions) {}

  /** One spoken sentence for each of the facts in the messages. */
  async sentences(
    messages: ChatMessage[],
    count: number,
    sessionId: string,
  ): Promise<string[]> {
    const content = await this.complete(sessionId, {
      messages,
      temperature: 0.2,
      max_tokens: 1500,
      response_format: {
        type: 'json_schema',
        json_schema: { name: 'sentences', strict: true, schema: SENTENCES },
      },
    });
    const { say } = sentences.parse(JSON.parse(content));
    if (say.length !== count) {
      throw new SarvamError(`Expected ${count} sentences, got ${say.length}`);
    }
    return say;
  }

  reply(messages: ChatMessage[], sessionId: string): Promise<string> {
    return this.complete(sessionId, {
      messages,
      temperature: 0.4,
      max_tokens: 400,
    });
  }

  private async complete(sessionId: string, options: object): Promise<string> {
    const completion = await callSarvam<Completion>(
      this.options,
      '/v2/chat/completions',
      {
        headers: {
          'content-type': 'application/json',
          // Keeps a session on one server, so its prompt stays cached.
          'x-session-affinity': sessionId,
        },
        body: JSON.stringify({
          model: 'sarvam-105b-conversations',
          ...options,
        }),
        timeoutMs: 8_000,
      },
    );
    const content = completion.choices[0]?.message.content?.trim();
    if (!content)
      throw new SarvamError('/v2/chat/completions returned no text');
    return content;
  }
}
