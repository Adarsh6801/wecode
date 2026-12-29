import { randomUUID } from 'node:crypto';
import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { toSpokenLanguage, type LanguageCode } from '../languages/languages.js';
import {
  findProblem,
  type Mode,
  type TaughtProblem,
} from '../problems/problems.js';
import {
  BoardReader,
  mayStartBoard,
  type BoardReading,
} from '../sarvam/board-reader.js';
import { CommandReader, type Command } from '../sarvam/command-reader.js';
import { SarvamChat } from '../sarvam/chat.js';
import { Prism, type Judgement, type Verdict } from '../sarvam/prism.js';
import { Translator } from '../sarvam/translate.js';
import { Vision } from '../sarvam/vision.js';
import { SpeechService } from '../speech/speech.service.js';
import { splitSentences } from '../speech/split-sentences.js';
import { applyActions, describe } from './board.js';
import { giveaways } from './giveaways.js';
import { lessonNotes } from './lesson-notes.js';
import { NEW_PROGRESS, nextMove } from './next-move.js';
import { isTimeZone, summarise, type LearnerProgress } from './progress.js';
import {
  describeScore,
  explanations,
  scoreSession,
  type Score,
} from './score.js';
import { SESSION_MODEL, type Session, type Turn } from './session.schema.js';
import { traceFacts, traceMessages, type TraceRequest } from './trace.js';
import { buildMessages, HISTORY_TURNS, type Lesson } from './tutor-prompt.js';

export const INTERVIEW_SECONDS = 15 * 60;

/** Longer than this, it is an answer and not a command for the app. */
const MAX_COMMAND_WORDS = 8;

/** Traces kept for each session. */
const MAX_TRACES = 5;

/** Earlier answers shown to Prism, for ideas given in pieces. */
const EARLIER_ANSWERS = 2;

/**
 * Undefined when it can't be told. A word or two like "hashmap" or "ஆமா" is
 * often heard as English, which mustn't switch the lesson to English.
 */
function languageOf({ text, language }: { text: string; language?: string }) {
  const heard = toSpokenLanguage(language);
  const short = text.trim().split(/\s+/).length <= 3;
  return heard === 'en-IN' && short ? undefined : heard;
}

/** For a request that has nothing to do with the problem. */
const NOT_AN_ANSWER: Judgement = {
  verdict: 'not_an_answer',
  idea: false,
  complexity: false,
  wants: 'other',
};

export interface TurnView {
  /** The turn's place in the session, for its English and verdict. */
  index: number;
  role: Turn['role'];
  text: string;
  language: LanguageCode;
  code?: string;
  /** Left out in interviews, where it would be a hint. */
  verdict?: Verdict;
  /** Paths to the spoken reply, a sentence each, to play in order. */
  audio: string[];
}

@Injectable()
export class SessionsService {
  private readonly logger = new Logger(SessionsService.name);
  private readonly openings = new Map<string, Promise<string>>();
  /** Parts of lesson notes, which are the same for every learner. */
  private readonly noteParts = new Map<string, Promise<string>>();

  constructor(
    @InjectModel(SESSION_MODEL) private readonly sessions: Model<Session>,
    private readonly chat: SarvamChat,
    private readonly speech: SpeechService,
    private readonly prism: Prism,
    private readonly translator: Translator,
    private readonly vision: Vision,
    private readonly boardReader: BoardReader,
    private readonly commandReader: CommandReader,
  ) {}

  async create({
    problemSlug,
    mode,
    language,
    learnerId,
  }: {
    problemSlug: string;
    mode: Mode;
    language: LanguageCode;
    learnerId?: string;
  }) {
    const problem = findProblem(problemSlug);
    if (!problem) throw new NotFoundException();
    const id = randomUUID();
    const opening: Turn = {
      role: 'tutor',
      text: await this.opening(problem, mode, language, id),
      language,
      move: 'open',
      at: new Date(),
    };
    await this.sessions.create({
      _id: id,
      learnerId,
      problemSlug,
      mode,
      language,
      progress: NEW_PROGRESS,
      turns: [opening],
      startedAt: new Date(),
    });
    return {
      sessionId: id,
      tutor: this.view(id, 0, opening, mode),
      secondsLeft: mode === 'interview' ? INTERVIEW_SECONDS : undefined,
    };
  }

  async exists(id: string): Promise<boolean> {
    return (await this.sessions.exists({ _id: id })) !== null;
  }

  /** Answers what the learner said, in the language they said it in. */
  async addTurn(
    id: string,
    said: { text: string; language?: string; code?: string },
  ) {
    const session = await this.findOpen(id);
    const { mode } = session;
    const problem = this.problemOf(session);
    const spokenIn = languageOf(said) ?? session.language;
    const learner: Turn = {
      role: 'learner',
      text: said.text,
      language: spokenIn,
      code: said.code,
      at: new Date(),
    };

    let startedAt = performance.now();
    const [commands, judged, reading, recent] = await Promise.all([
      timeUp(session) ? [] : this.readCommands(learner),
      this.judge(problem, session.turns, learner),
      this.readBoard(session, problem, learner),
      this.withEnglish(session, spokenIn),
    ]);
    const asked = commands.find((each) => each.do === 'set_language');
    // Said to the app, so it is no part of the lesson and isn't saved.
    if (commands.length > 0 && !asked) return { commands };
    // Asking for another language is answered by the tutor, in that language.
    const language = asked?.language ?? spokenIn;
    const judgement = asked ? NOT_AN_ANSWER : judged;
    const history = asked ? await this.withEnglish(session, language) : recent;
    const judge = Math.round(performance.now() - startedAt);
    // Someone who wants to stop isn't talking about the whiteboard.
    const { board, facts } = applyActions(
      session.board ?? undefined,
      judgement?.wants === 'finish' ? [] : reading.actions,
    );
    // Moving a pointer is neither an answer to judge nor a step forward.
    const onlyBoard =
      reading.onlyCommands && facts.length > 0 && !timeUp(session);
    const { move, progress } = onlyBoard
      ? { move: 'board' as const, progress: session.progress }
      : nextMove(session.progress, {
          mode,
          judgement,
          sentCode: said.code !== undefined,
          timeUp: timeUp(session),
        });
    learner.verdict = onlyBoard
      ? undefined
      : labelFor(judgement, session.progress.idea || said.code !== undefined);

    startedAt = performance.now();
    const [text, score] = await Promise.all([
      this.say(
        {
          problem,
          mode,
          move,
          progress,
          language,
          turns: [...history, learner],
          board,
          boardFacts: facts,
        },
        id,
      ),
      move === 'wrap_up'
        ? this.score(problem, {
            mode,
            progress,
            turns: [...session.turns, learner],
          })
        : undefined,
    ]);
    const timings = { judge, llm: Math.round(performance.now() - startedAt) };
    const tutor: Turn = {
      role: 'tutor',
      text,
      language,
      move,
      timings,
      at: new Date(),
    };

    // Both turns are saved together, so a failed reply leaves no half turn.
    const count = await this.save(id, [learner, tutor], {
      language,
      progress,
      board: board ?? null,
      ...(score && { endedAt: new Date(), rubric: score.rubric }),
    });
    return {
      learner: this.view(id, count - 2, learner, mode),
      tutor: this.view(id, count - 1, tutor, mode),
      board,
      ended: score !== undefined,
      score,
      timings,
    };
  }

  /** Wraps up when the learner taps End or the interview clock runs out. */
  async finish(id: string) {
    const session = await this.findOpen(id);
    const { mode, language, progress } = session;
    const problem = this.problemOf(session);
    const turns = await this.withEnglish(session, language);
    const [text, score] = await Promise.all([
      this.say(
        { problem, mode, move: 'wrap_up', progress, language, turns },
        id,
      ),
      this.score(problem, session),
    ]);
    const tutor: Turn = {
      role: 'tutor',
      text,
      language,
      move: 'wrap_up',
      at: new Date(),
    };
    const count = await this.save(id, [tutor], {
      endedAt: new Date(),
      rubric: score.rubric,
    });
    return {
      tutor: this.view(id, count - 1, tutor, mode),
      ended: true,
      score,
    };
  }

  async scoreInWords(id: string): Promise<string> {
    const session = await this.find(id);
    if (!session.endedAt) throw new NotFoundException();
    return describeScore(
      scoreSession(session, session.rubric?.communication ?? null),
    );
  }

  /** What to remember from a lesson, in the language it ended in. */
  async lessonNotes(id: string) {
    const session = await this.find(id);
    if (!session.endedAt) throw new NotFoundException();
    const { language } = session;
    const parts = lessonNotes(this.problemOf(session), session);
    return {
      language,
      parts: await Promise.all(
        parts.map(async ({ heading, text, keep }) => ({
          heading: await this.translateNote(heading, language),
          text: keep ? text : await this.translateNote(text, language),
          // Translating can blur a technical step, so the original stays.
          english: keep || language === 'en-IN' ? undefined : text,
        })),
      ),
    };
  }

  /** In English if translating fails, which is better than nothing. */
  private translateNote(text: string, language: LanguageCode): Promise<string> {
    const key = `${language}:${text}`;
    let translated = this.noteParts.get(key);
    if (!translated) {
      translated = this.translator.translate(text, 'en-IN', language);
      translated.catch(() => this.noteParts.delete(key));
      this.noteParts.set(key, translated);
    }
    return translated.catch((error: unknown) => {
      this.logger.warn(`Notes not translated: ${String(error)}`);
      return text;
    });
  }

  async timeLeftInWords(id: string): Promise<string> {
    const { mode, startedAt } = await this.find(id);
    if (mode === 'practice') return 'Practice has no time limit.';
    const minutes = Math.ceil(
      (INTERVIEW_SECONDS - (Date.now() - startedAt.getTime()) / 1000) / 60,
    );
    if (minutes <= 1) return 'You have less than a minute left.';
    return `You have about ${minutes} minutes left.`;
  }

  /** What a learner has done so far, by their own calendar. */
  async progress(
    learnerId: string,
    timeZone = 'Asia/Kolkata',
  ): Promise<LearnerProgress> {
    const sessions = await this.sessions
      .find({ learnerId })
      .select(
        'problemSlug mode progress rubric turns.role turns.at turns.verdict turns.code',
      )
      .lean();
    return summarise(
      sessions,
      new Date(),
      isTimeZone(timeZone) ? timeZone : 'Asia/Kolkata',
    );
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
   * Explains what the learner's code did, a sentence for each step and for the
   * problem that stopped it. Without `say`, the page shows the plain facts.
   */
  async trace(id: string, request: TraceRequest) {
    const session = await this.find(id);
    // Seeing the code run is help, which an interviewer wouldn't give.
    if (session.mode === 'interview' && !session.endedAt) {
      throw new ConflictException({ code: 'interview_open' });
    }
    const facts = traceFacts(request);
    if (facts.length === 0) return { steps: [] };
    const language = toSpokenLanguage(request.language) ?? session.language;
    const { title, notes } = this.problemOf(session);
    const say = await this.chat
      .sentences(
        traceMessages(facts, title, notes.example, language),
        facts.length,
        id,
      )
      .catch((error: unknown) => {
        this.logger.warn(`Trace not explained: ${String(error)}`);
        return undefined;
      });
    if (!say) return { steps: [] };
    const trace = { id: randomUUID(), language, say };
    await this.sessions.updateOne(
      { _id: id },
      { $push: { traces: { $each: [trace], $slice: -MAX_TRACES } } },
    );
    return {
      steps: say.map((text, step) => ({
        text,
        audio: `/api/sessions/${id}/traces/${trace.id}/audio/${step}`,
      })),
    };
  }

  async traceAudio(id: string, traceId: string, step: number): Promise<Buffer> {
    const { traces } = await this.find(id);
    const trace = traces?.find((each) => each.id === traceId);
    const sentence = trace?.say[step];
    if (!trace || !sentence) throw new NotFoundException();
    return this.speech.speak(sentence, trace.language);
  }

  /** Reads code from a photo. The photo itself is not saved. */
  async readPhoto(id: string, photo: Buffer, type: 'image/jpeg' | 'image/png') {
    await this.find(id);
    return this.vision.readCode(photo, type);
  }

  /**
   * The opening depends on nothing the learner did, so it is written once for
   * each problem, language and mode, and then starts at once.
   */
  private opening(
    problem: TaughtProblem,
    mode: Mode,
    language: LanguageCode,
    sessionId: string,
  ): Promise<string> {
    const key = `${problem.slug}:${mode}:${language}`;
    let opening = this.openings.get(key);
    if (!opening) {
      opening = this.say(
        {
          problem,
          mode,
          move: 'open',
          progress: NEW_PROGRESS,
          language,
          turns: [],
        },
        sessionId,
      );
      opening.catch(() => this.openings.delete(key));
      this.openings.set(key, opening);
    }
    return opening;
  }

  /** Puts a move into words, and never gives the approach away too early. */
  private async say(lesson: Lesson, sessionId: string): Promise<string> {
    const { problem, move, progress, turns, language } = lesson;
    const messages = buildMessages(lesson);
    const learnerSaid = turns
      .filter(({ role }) => role === 'learner')
      .map(({ text }) => text);
    const leaks = (reply: string) =>
      giveaways(reply, {
        problem,
        move,
        hasIdea: progress.idea,
        learnerSaid,
      });

    const reply = await this.chat.reply(messages, sessionId);
    const leaked = leaks(reply);
    if (leaked.length === 0) return reply;

    messages[0].content += `\nYour reply must not contain any of these words: ${leaked.join(', ')}. The learner has to find that themselves.`;
    const second = await this.chat.reply(messages, sessionId);
    if (leaks(second).length === 0) return second;

    this.logger.warn(`${problem.slug} ${move} gave the approach away twice`);
    const { statement, question, hint, bigHint } = problem.notes;
    const written =
      move === 'open'
        ? `${statement} How would you start?`
        : move === 'hint'
          ? hint
          : move === 'big_hint'
            ? bigHint
            : question;
    return this.translator.translate(written, 'en-IN', language);
  }

  /** Undefined when Prism fails, which must not stop the lesson. */
  private judge(
    { notes }: TaughtProblem,
    turns: Turn[],
    { text, code }: Turn,
  ): Promise<Judgement | undefined> {
    return this.prism
      .judge({
        problem: notes,
        question:
          turns.findLast(
            ({ role, move }) => role === 'tutor' && move !== 'board',
          )?.text ?? '',
        earlier: turns
          .filter(({ role, code: sent }) => role === 'learner' && !sent)
          .slice(-EARLIER_ANSWERS)
          .map((turn) => turn.text),
        text,
        code,
      })
      .catch((error: unknown) => {
        this.logger.warn(`Not judged: ${String(error)}`);
        return undefined;
      });
  }

  /** Only short ones are checked. None when that fails. */
  private readCommands({ text, code }: Turn): Promise<Command[]> {
    if (code || text.split(/\s+/).length > MAX_COMMAND_WORDS) {
      return Promise.resolve([]);
    }
    return this.commandReader.read(text, 'session').catch((error: unknown) => {
      this.logger.warn(`Commands not read: ${String(error)}`);
      return [];
    });
  }

  /** Finds whiteboard commands. None when that fails, like the judging. */
  private readBoard(
    { board }: Session,
    { notes }: TaughtProblem,
    { text, code }: Turn,
  ): Promise<BoardReading> {
    const nothing: BoardReading = { actions: [], onlyCommands: false };
    if (code || (!board && !mayStartBoard(text)))
      return Promise.resolve(nothing);
    return this.boardReader
      .read(text, {
        board: board ? describe(board) : undefined,
        example: notes.example,
      })
      .catch((error: unknown) => {
        this.logger.warn(`Whiteboard not read: ${String(error)}`);
        return nothing;
      });
  }

  /** Without a rating from Prism, clarity counts as not reached. */
  private async score(
    { notes }: TaughtProblem,
    session: Pick<Session, 'mode' | 'progress' | 'turns'>,
  ): Promise<Score> {
    const said = explanations(session.turns);
    const clarity = said.length
      ? await this.prism
          .rateClarity(notes.statement, said)
          .catch((error: unknown) => {
            this.logger.warn(`Clarity not rated: ${String(error)}`);
            return null;
          })
      : null;
    return scoreSession(session, clarity);
  }

  private problemOf({ problemSlug }: Session): TaughtProblem {
    const problem = findProblem(problemSlug);
    if (!problem) throw new NotFoundException();
    return problem;
  }

  /** Adds turns to a session that is still open, and returns how many it has. */
  private async save(
    id: string,
    turns: Turn[],
    changes: Partial<Session>,
  ): Promise<number> {
    const updated = await this.sessions
      .findOneAndUpdate(
        { _id: id, endedAt: { $exists: false } },
        { $push: { turns: { $each: turns } }, $set: changes },
        { returnDocument: 'after', projection: { turns: 1 } },
      )
      .lean();
    if (!updated) throw new ConflictException({ code: 'session_ended' });
    return updated.turns.length;
  }

  private async findOpen(id: string): Promise<Session> {
    const session = await this.find(id);
    if (session.endedAt) throw new ConflictException({ code: 'session_ended' });
    return session;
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
    fields: Pick<Turn, 'english'>,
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

  private view(id: string, index: number, turn: Turn, mode: Mode): TurnView {
    const { role, text, language, code } = turn;
    const verdict = mode === 'practice' ? turn.verdict : undefined;
    const audio =
      role === 'tutor'
        ? splitSentences(text).map(
            (_, part) => `/api/sessions/${id}/turns/${index}/audio/${part}`,
          )
        : [];
    return { index, role, text, language, code, verdict, audio };
  }
}

function timeUp({ mode, startedAt }: Session): boolean {
  const seconds = (Date.now() - startedAt.getTime()) / 1000;
  return mode === 'interview' && seconds >= INTERVIEW_SECONDS;
}

/**
 * The label shown on an answer. Naming the right data structure isn't the whole
 * approach yet, so until the learner has explained it, that is "partly".
 */
function labelFor(
  judgement: Judgement | undefined,
  pastIdea: boolean,
): Verdict | undefined {
  if (!judgement) return undefined;
  const { verdict, idea, complexity } = judgement;
  const explained = pastIdea || idea || complexity;
  return verdict === 'on_track' && !explained ? 'partly' : verdict;
}
