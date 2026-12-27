import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { LANGUAGES, type LanguageCode } from '../languages/languages.js';
import { findProblem } from '../problems/problems.js';
import { PROBLEM_LIST } from '../problems/problem-list.js';
import { ProblemsService } from '../problems/problems.service.js';
import { Translator } from '../sarvam/translate.js';
import { inWords } from '../sessions/progress.js';
import { SessionsService } from '../sessions/sessions.service.js';
import { SpeechService } from '../speech/speech.service.js';
import { PHRASES, type PhraseName } from './phrases.js';

/**
 * Speaks for the app itself. It only says things from here, never text from
 * the browser, so it can't be used as a free text-to-speech service.
 */
@Injectable()
export class PhrasesService {
  private readonly logger = new Logger(PhrasesService.name);
  private readonly translated = new Map<string, Promise<string>>();

  constructor(
    private readonly translator: Translator,
    private readonly speech: SpeechService,
    private readonly problems: ProblemsService,
    private readonly sessions: SessionsService,
  ) {}

  async phrase(name: PhraseName, language: LanguageCode): Promise<Buffer> {
    const key = `${name}:${language}`;
    let text = this.translated.get(key);
    if (!text) {
      text = this.translator.translate(PHRASES[name], 'en-IN', language);
      text.catch(() => this.translated.delete(key));
      this.translated.set(key, text);
    }
    return this.speech.speak(
      await this.orEnglish(text, PHRASES[name]),
      language,
    );
  }

  /** Each language says its own name. */
  language(code: LanguageCode): Promise<Buffer> {
    return this.speech.speak(`${LANGUAGES[code].native}.`, code);
  }

  /** Titles stay in English, which is how learners know them. */
  title(slug: string, language: LanguageCode): Promise<Buffer> {
    const problem = findProblem(slug);
    if (!problem) throw new NotFoundException();
    return this.speech.speak(`${problem.title}.`, language);
  }

  week(number: number, language: LanguageCode): Promise<Buffer> {
    const problem = PROBLEM_LIST.find(({ week }) => week === number);
    if (!problem) throw new NotFoundException();
    return this.speech.speak(`Week ${number}, ${problem.topic}.`, language);
  }

  async statement(slug: string, language: LanguageCode): Promise<Buffer> {
    const problem = findProblem(slug);
    if (!problem) throw new NotFoundException();
    const text = await this.problems.translate(slug, language);
    return this.speech.speak(text ?? problem.notes.statement, language);
  }

  async progress(
    learnerId: string,
    timeZone: string | undefined,
    language: LanguageCode,
  ): Promise<Buffer> {
    return this.say(
      inWords(await this.sessions.progress(learnerId, timeZone)),
      language,
    );
  }

  async score(sessionId: string, language: LanguageCode): Promise<Buffer> {
    return this.say(await this.sessions.scoreInWords(sessionId), language);
  }

  async timeLeft(sessionId: string, language: LanguageCode): Promise<Buffer> {
    return this.say(await this.sessions.timeLeftInWords(sessionId), language);
  }

  private async say(english: string, language: LanguageCode): Promise<Buffer> {
    const text = this.translator.translate(english, 'en-IN', language);
    return this.speech.speak(await this.orEnglish(text, english), language);
  }

  /** English is better than silence when translating fails. */
  private orEnglish(text: Promise<string>, english: string): Promise<string> {
    return text.catch((error: unknown) => {
      this.logger.warn(`Phrase not translated: ${String(error)}`);
      return english;
    });
  }
}
