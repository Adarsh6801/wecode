import type { LanguageCode } from '../languages/languages.js';
import { callSarvam, type SarvamOptions } from './http.js';

/** Mayura answers in half the time, but takes shorter text. */
const MAYURA_MAX_LENGTH = 1000;

/** Translation with Mayura, or Sarvam Translate for longer text. */
export class Translator {
  constructor(private readonly options: SarvamOptions) {}

  /** Accepts up to 2,000 characters. */
  async toEnglish(text: string, from: LanguageCode): Promise<string> {
    const result = await callSarvam<{ translated_text: string }>(
      this.options,
      '/translate',
      {
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          input: text,
          source_language_code: from,
          target_language_code: 'en-IN',
          model:
            text.length <= MAYURA_MAX_LENGTH
              ? 'mayura:v1'
              : 'sarvam-translate:v1',
        }),
        timeoutMs: 10_000,
      },
    );
    return result.translated_text;
  }
}
