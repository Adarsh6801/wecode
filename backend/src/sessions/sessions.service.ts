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
import { SpeechService } from '../speech/speech.service.js';
import { splitSentences } from '../speech/split-sentences.js';
import { SESSION_MODEL, type Session, type Turn } from './session.schema.js';
import { buildMessages } from './tutor-prompt.js';

export interface TurnView {
  role: Turn['role'];
  text: string;
  language: LanguageCode;
  /** Paths to the spoken reply, a sentence each, to play in order. */
  audio: string[];
}

@Injectable()
export class SessionsService {
  constructor(
    @InjectModel(SESSION_MODEL) private readonly sessions: Model<Session>,
    private readonly chat: SarvamChat,
    private readonly speech: SpeechService,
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
  async addTurn(id: string, text: string, heardLanguage?: string) {
    const session = await this.find(id);
    const language = toSpokenLanguage(heardLanguage) ?? session.language;
    const learner: Turn = { role: 'learner', text, language, at: new Date() };

    const startedAt = performance.now();
    const reply = await this.chat.reply(
      buildMessages([...session.turns, learner], language),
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
    const turn = (await this.find(id)).turns[turnIndex];
    const sentence =
      turn?.role === 'tutor' ? splitSentences(turn.text)[part] : undefined;
    if (!turn || !sentence) throw new NotFoundException();
    return this.speech.speak(sentence, turn.language);
  }

  private async find(id: string): Promise<Session> {
    const session = await this.sessions.findById(id).lean();
    if (!session) throw new NotFoundException();
    return session;
  }

  private view(id: string, index: number, turn: Turn): TurnView {
    const { role, text, language } = turn;
    const audio =
      role === 'tutor'
        ? splitSentences(text).map(
            (_, part) => `/api/sessions/${id}/turns/${index}/audio/${part}`,
          )
        : [];
    return { role, text, language, audio };
  }
}
