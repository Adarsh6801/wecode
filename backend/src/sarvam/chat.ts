import { callSarvam, SarvamError, type SarvamOptions } from './http.js';

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface Completion {
  choices: { message: { content: string | null } }[];
}

/** Replies from Sarvam 105B, on the variant tuned for spoken conversation. */
export class SarvamChat {
  constructor(private readonly options: SarvamOptions) {}

  async reply(messages: ChatMessage[], sessionId: string): Promise<string> {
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
          messages,
          temperature: 0.4,
          max_tokens: 400,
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
