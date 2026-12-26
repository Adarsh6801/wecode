import type { LanguageCode } from '../languages/languages.js';
import { callSarvam, type SarvamOptions } from './http.js';

/**
 * Translation with Sarvam Translate. Mayura was tried too, but mistranslated
 * mixed-language sentences about code, and was no faster.
 */
export class Translator {
  constructor(private readonly options: SarvamOptions) {}

  toEnglish(text: string, from: LanguageCode): Promise<string> {
    return this.translate(text, from, 'en-IN');
  }

  /** Accepts up to 2,000 characters. */
  async translate(
    text: string,
    from: LanguageCode,
    to: LanguageCode,
  ): Promise<string> {
    if (from === to) return text;
    const result = await callSarvam<{ translated_text: string }>(
      this.options,
      '/translate',
      {
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          input: text,
          source_language_code: from,
          target_language_code: to,
          model: 'sarvam-translate:v1',
        }),
        timeoutMs: 10_000,
      },
    );
    return result.translated_text;
  }
}
