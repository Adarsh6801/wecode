import { randomUUID } from 'node:crypto';
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import {
  GREETINGS,
  toSpokenLanguage,
  type LanguageCode,
} from '../languages/languages.js';
import { SarvamChat } from '../sarvam/chat.js';
import { Prism, type Verdict } from '../sarvam/prism.js';
import { Translator } from '../sarvam/translate.js';
import { Vision } from '../sarvam/vision.js';
import { SpeechService } from '../speech/speech.service.js';
import { splitSentences } from '../speech/split-sentences.js';
import { SESSION_MODEL, type Session, type Turn } from './session.schema.js';
import { buildMessages, HISTORY_TURNS } from './tutor-prompt.js';

export interface TurnView {
  /** The turn's place in the session, for its English and verdict. */
  index: number;
  role: Turn['role'];
  text: string;
  language: LanguageCode;
  code?: string;
  /** Paths to the spoken reply, a sentence each, to play in order. */
  audio: string[];
}

@Injectable()
export class SessionsService {
  constructor(
    @InjectModel(SESSION_MODEL) private readonly sessions: Model<Session>,
    private readonly chat: SarvamChat,
    private readonly speech: SpeechService,
    private readonly prism: Prism,
    private readonly translator: Translator,
    private readonly vision: Vision,
  ) {}

  async create(language: LanguageCode) {
    const greeting: Turn = {
      role: 'tutor',
      text: GREETINGS[language],
      language,
      at: new Date(),
    };
    const session = await this.sessions.create({
      _id: randomUUID(),
      language,
      turns: [greeting],
      startedAt: new Date(),
    });
    return {
      sessionId: session._id,
      tutor: this.view(session._id, 0, greeting),
    };
  }

  async exists(id: string): Promise<boolean> {
    return (await this.sessions.exists({ _id: id })) !== null;
  }

  /** Answers what the learner said, in the language they said it in. */
  async addTurn(
    id: string,
    {
      text,
      language: heard,
      code,
    }: { text: string; language?: string; code?: string },
  ) {
    const session = await this.find(id);
    const language = toSpokenLanguage(heard) ?? session.language;
    const learner: Turn = {
      role: 'learner',
      text,
      language,
      code,
      at: new Date(),
    };

    const history = await this.withEnglish(session, language);
    const startedAt = performance.now();
    const reply = await this.chat.reply(
      buildMessages([...history, learner], language),
      id,
    );
    const timings = { llm: Math.round(performance.now() - startedAt) };
    const tutor: Turn = {
      role: 'tutor',
      text: reply,
      language,
      timings,
      at: new Date(),
    };

    // Both turns are saved together, so a failed reply leaves no half turn.
    const updated = await this.sessions
      .findByIdAndUpdate(
        id,
        { $push: { turns: { $each: [learner, tutor] } }, $set: { language } },
        { returnDocument: 'after', projection: { turns: 1 } },
      )
      .lean();
    if (!updated) throw new NotFoundException();
    return {
      learner: this.view(id, updated.turns.length - 2, learner),
      tutor: this.view(id, updated.turns.length - 1, tutor),
      timings,
    };
  }

  /** Only speaks what the tutor said, so this can't be used as a free TTS. */
  async audio(id: string, turnIndex: number, part: number): Promise<Buffer> {
    const turn = await this.findTurn(id, turnIndex);
    const sentence =
      turn.role === 'tutor' ? splitSentences(turn.text)[part] : undefined;
    if (!sentence) throw new NotFoundException();
    return this.speech.speak(sentence, turn.language);
  }

  /** The turn in English. Translated once, then kept with the turn. */
  async english(id: string, index: number): Promise<string> {
    const turn = await this.findTurn(id, index);
    if (turn.language === 'en-IN') return turn.text;
    if (turn.english) return turn.english;
    const english = await this.translator.toEnglish(turn.text, turn.language);
    await this.annotate(id, index, { english });
    return english;
  }

  /**
   * How well a learner's turn answered the tutor. Asked for after the reply,
   * so judging never slows it down; the next reply takes it into account.
   */
  async verdict(id: string, index: number): Promise<Verdict | undefined> {
    const session = await this.find(id);
    const turn = session.turns[index];
    if (turn?.role !== 'learner') throw new NotFoundException();
    if (turn.verdict) return turn.verdict;
    const question = session.turns[index - 1]?.text ?? '';
    const verdict = await this.prism.judge(question, turn);
    if (verdict) await this.annotate(id, index, { verdict });
    return verdict;
  }

  /** Reads code from a photo. The photo itself is not saved. */
  async readPhoto(id: string, photo: Buffer, type: 'image/jpeg' | 'image/png') {
    await this.find(id);
    return this.vision.readCode(photo, type);
  }

  /**
   * Makes sure recent turns in other languages have their English, which the
   * tutor needs after a language switch. Subtitles have usually added it.
   */
  private withEnglish(session: Session, language: LanguageCode) {
    const firstRecent = session.turns.length - HISTORY_TURNS;
    return Promise.all(
      session.turns.map(async (turn, index) => {
        const needed = index >= firstRecent && turn.language !== language;
        if (!needed || turn.english || turn.language === 'en-IN') return turn;
        const english = await this.english(session._id, index).catch(
          () => undefined,
        );
        return { ...turn, english };
      }),
    );
  }

  private async annotate(
    id: string,
    index: number,
    fields: Pick<Turn, 'english' | 'verdict'>,
  ): Promise<void> {
    const changes = Object.entries(fields).map(([field, value]) => [
      `turns.${index}.${field}`,
      value,
    ]);
    await this.sessions.updateOne(
      { _id: id },
      { $set: Object.fromEntries(changes) },
    );
  }

  private async findTurn(id: string, index: number): Promise<Turn> {
    const turn = (await this.find(id)).turns[index];
    if (!turn) throw new NotFoundException();
    return turn;
  }

  private async find(id: string): Promise<Session> {
    const session = await this.sessions.findById(id).lean();
    if (!session) throw new NotFoundException();
    return session;
  }

  private view(id: string, index: number, turn: Turn): TurnView {
    const { role, text, language, code } = turn;
    const audio =
      role === 'tutor'
        ? splitSentences(text).map(
            (_, part) => `/api/sessions/${id}/turns/${index}/audio/${part}`,
          )
        : [];
    return { index, role, text, language, code, audio };
  }
}
