import { Injectable } from '@nestjs/common';
import type { LanguageCode } from '../languages/languages.js';
import { Bulbul } from '../sarvam/bulbul.js';

const MAX_CACHED = 200;

/**
 * Speaks text, remembering recent audio in memory. Greetings and replays then
 * cost no credits, and no learner audio is ever written to disk.
 */
@Injectable()
export class SpeechService {
  private readonly cache = new Map<string, Promise<Buffer>>();

  constructor(private readonly bulbul: Bulbul) {}

  speak(text: string, language: LanguageCode): Promise<Buffer> {
    const key = `${language}:${text}`;
    let audio = this.cache.get(key);
    if (audio) {
      this.cache.delete(key); // re-added below as the most recent
    } else {
      audio = this.bulbul.speak(text, language);
      audio.catch(() => this.cache.delete(key));
    }
    this.cache.set(key, audio);
    if (this.cache.size > MAX_CACHED) {
      this.cache.delete(this.cache.keys().next().value!);
    }
    return audio;
  }
}
