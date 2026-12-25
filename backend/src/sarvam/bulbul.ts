import { LANGUAGES, type LanguageCode } from '../languages/languages.js';
import { callSarvam, SarvamError, type SarvamOptions } from './http.js';

/** Text to speech with Bulbul v4 Flash. */
export class Bulbul {
  constructor(private readonly options: SarvamOptions) {}

  /** Returns MP3 bytes. Bulbul accepts up to 2,500 characters a call. */
  async speak(text: string, language: LanguageCode): Promise<Buffer> {
    const { audios } = await callSarvam<{ audios: string[] }>(
      this.options,
      '/text-to-speech',
      {
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          text,
          language_code: language,
          // Without a model the API falls back to bulbul:v3.
          model: 'bulbul:v4-flash',
          speaker: LANGUAGES[language].speaker,
          output_audio_codec: 'mp3',
          speech_sample_rate: 24000,
        }),
        timeoutMs: 10_000,
      },
    );
    if (!audios?.[0])
      throw new SarvamError('/text-to-speech returned no audio');
    return Buffer.from(audios[0], 'base64');
  }
}
