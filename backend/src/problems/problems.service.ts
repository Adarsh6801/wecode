import { createHash } from 'node:crypto';
import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import type { LanguageCode } from '../languages/languages.js';
import { Translator } from '../sarvam/translate.js';
import { findProblem } from './problems.js';
import { TRANSLATION_MODEL, type Translation } from './translation.schema.js';

@Injectable()
export class ProblemsService {
  private readonly logger = new Logger(ProblemsService.name);
  private readonly running = new Map<string, Promise<string>>();

  constructor(
    @InjectModel(TRANSLATION_MODEL)
    private readonly translations: Model<Translation>,
    private readonly translator: Translator,
  ) {}

  /**
   * The statement in the learner's language. Translated the first time someone
   * asks and then saved, so each one is paid for once and only if it is read.
   * Undefined when that fails, and the learner reads it in English.
   */
  async translate(
    slug: string,
    language: LanguageCode,
  ): Promise<string | undefined> {
    const statement = findProblem(slug)?.notes.statement;
    if (!statement || language === 'en-IN') return undefined;
    // The hash makes an edited statement count as a new one.
    const hash = createHash('sha256').update(statement).digest('hex');
    const id = `${slug}:${language}:${hash.slice(0, 12)}`;
    let running = this.running.get(id);
    if (!running) {
      running = this.findOrTranslate(id, statement, language).finally(() =>
        this.running.delete(id),
      );
      this.running.set(id, running);
    }
    return running.catch((error: unknown) => {
      this.logger.warn(`${slug} not translated: ${String(error)}`);
      return undefined;
    });
  }

  private async findOrTranslate(
    id: string,
    statement: string,
    language: LanguageCode,
  ): Promise<string> {
    const saved = await this.translations.findById(id).lean();
    if (saved) return saved.text;
    const text = await this.translator.translate(statement, 'en-IN', language);
    await this.translations.updateOne({ _id: id }, { text }, { upsert: true });
    return text;
  }
}
