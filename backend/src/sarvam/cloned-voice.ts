import type { LanguageCode } from '../languages/languages.js';
import { callSarvam, SarvamError, type SarvamOptions } from './http.js';

/** The longest text the API takes. */
export const MAX_CLONED_TEXT = 1000;

/** Speaks in a voice saved with `npm run clone:voice`, in any language. */
export class ClonedVoice {
  constructor(
    private readonly options: SarvamOptions,
    readonly voiceId?: string,
  ) {}

  /** Returns MP3 bytes. */
  async speak(text: string, language: LanguageCode): Promise<Buffer> {
    if (!this.voiceId) throw new Error('No cloned voice is set');
    const form = new FormData();
    form.set('voice_id', this.voiceId);
    form.set('text', text);
    form.set('language_code', language);
    form.set('output_audio_codec', 'mp3');
    form.set('speech_sample_rate', '24000');
    const { audio_b64: audio } = await callSarvam<{ audio_b64: string }>(
      this.options,
      '/voices/clone',
      { body: form, timeoutMs: 6_000 },
    );
    if (!audio) throw new SarvamError('/voices/clone returned no audio');
    return Buffer.from(audio, 'base64');
  }
}
