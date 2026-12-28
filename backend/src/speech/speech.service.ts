import { Injectable, Logger } from '@nestjs/common';
import type { LanguageCode } from '../languages/languages.js';
import { Bulbul } from '../sarvam/bulbul.js';
import { ClonedVoice, MAX_CLONED_TEXT } from '../sarvam/cloned-voice.js';

const MAX_CACHED = 200;

/** How long Bulbul takes over after the cloned voice fails. */
const CLONE_REST_MS = 5 * 60_000;

/**
 * Speaks text, remembering recent audio in memory. Greetings and replays then
 * cost no credits, and no learner audio is ever written to disk.
 */
@Injectable()
export class SpeechService {
  private readonly logger = new Logger(SpeechService.name);
  private readonly cache = new Map<string, Promise<Buffer>>();
  private restUntil = 0;

  constructor(
    private readonly bulbul: Bulbul,
    private readonly cloned: ClonedVoice,
  ) {}

  speak(text: string, language: LanguageCode): Promise<Buffer> {
    const key = `${language}:${text}`;
    let audio = this.cache.get(key);
    if (audio) {
      this.cache.delete(key); // re-added below as the most recent
    } else {
      audio = this.generate(text, language);
      audio.catch(() => this.cache.delete(key));
    }
    this.cache.set(key, audio);
    if (this.cache.size > MAX_CACHED) {
      this.cache.delete(this.cache.keys().next().value!);
    }
    return audio;
  }

  /** The cloned voice when there is one, and Bulbul whenever it can't speak. */
  private async generate(
    text: string,
    language: LanguageCode,
  ): Promise<Buffer> {
    const useClone =
      this.cloned.voiceId &&
      text.length <= MAX_CLONED_TEXT &&
      Date.now() >= this.restUntil;
    if (useClone) {
      try {
        return await this.cloned.speak(text, language);
      } catch (error) {
        this.restUntil = Date.now() + CLONE_REST_MS;
        this.logger.warn(`Cloned voice failed, using Bulbul: ${String(error)}`);
      }
    }
    return this.bulbul.speak(text, language);
  }
}
