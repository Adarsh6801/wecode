import {
  CommandRouter,
  type Command,
  type Reply,
  type RunCommand,
  type Screen,
  type Voice,
} from "@/commands/commands";
import { say } from "@/commands/say";
import {
  ApiError,
  limitOf,
  type Limit,
  type Api,
  type Board,
  type Score,
  type SessionStart,
  type Turn,
} from "@/lib/api";
import type { LanguageCode } from "@/lib/languages";
import type { Trace } from "@/trace/trace";
import type { CaptionHandlers, Captions } from "./captions";
import type { ListenMode, Microphone } from "./microphone";
import { isEcho } from "./echo";
import type { Player } from "./player";

export type Phase =
  | "connecting"
  /** Ready for the learner: listening, or waiting for the button or a typed answer. */
  | "ready"
  | "hearing"
  | "thinking"
  | "speaking"
  /** The tutor has wrapped up. The conversation can still be read. */
  | "ended"
  | "failed";

export type Notice =
  | "not_heard"
  | "not_understood"
  | "mic_blocked"
  | "captions_failed"
  | "tutor_failed"
  | "audio_failed"
  /** Its own voice reached the microphone, so it stopped listening over it. */
  | "heard_itself"
  | Limit;

export interface VoiceState {
  phase: Phase;
  mode: ListenMode;
  muted: boolean;
  /** False when the learner has no microphone and types instead. */
  hasMic: boolean;
  /** The learner can cut in by talking while the tutor speaks. */
  canInterrupt: boolean;
  /** It is listening for that right now. */
  listeningOver: boolean;
  /** The code sheet is open. */
  codeOpen: boolean;
  /** The code being traced. */
  tracing?: string;
  /** What they can say here is on screen. */
  helpOpen: boolean;
  /** Whether turns show their English subtitle. */
  showEnglish: boolean;
  turns: Turn[];
  /** The array on screen, once the learner has said one. */
  board?: Board;
  /** How it went, once the tutor has wrapped up. */
  score?: Score;
  /** What the learner is saying right now. */
  caption: string;
  /** The language last heard, for the chip. */
  heardLanguage: string;
  /** When the interview is over, on the `performance.now()` clock. */
  endsAt?: number;
  notice?: Notice;
}

export interface SessionOptions extends SessionStart {
  /** Whether they can cut in by talking. */
  canInterrupt?: boolean;
}

export interface VoiceDeps {
  api: Pick<
    Api,
    | "createSession"
    | "addTurn"
    | "finish"
    | "english"
    | "readPhoto"
    | "trace"
    | "readCommands"
  >;
  microphone: Microphone;
  player: Player;
  createCaptions(sessionId: string, handlers: CaptionHandlers): Captions;
}

let created = 0;

/**
 * One spoken session: listen, caption, ask the tutor, speak the reply, listen
 * again. Holds no React or browser code, so it is tested with fakes.
 */
export class VoiceSession implements Voice {
  private state: VoiceState;
  private readonly subscribers = new Set<() => void>();
  /** Known once it has started. */
  sessionId = "";
  private readonly commands = new CommandRouter();
  /** Goes up with each clip, so only the latest one ends the speaking. */
  private clip = 0;
  private captions?: Captions;
  /** The learner has left. */
  private left = false;
  private wrappedUp = false;
  private lastSaid: string[] = [];
  /** The tutor's words being spoken, while the learner may cut in. */
  private over?: { audio: string[]; text: string };
  /** What cutting in left unsaid, until it's clear they really spoke. */
  private unsaid?: { audio: string[]; text: string };
  private clock?: ReturnType<typeof setTimeout>;
  /** Tells sessions apart on this page. */
  readonly id = (created += 1);

  constructor(
    private readonly deps: VoiceDeps,
    private readonly options: SessionOptions,
  ) {
    this.state = {
      phase: "connecting",
      mode: "conversation",
      muted: false,
      hasMic: true,
      canInterrupt: options.canInterrupt === true,
      listeningOver: false,
      codeOpen: false,
      helpOpen: false,
      showEnglish: true,
      turns: [],
      caption: "",
      heardLanguage: options.language,
    };
  }

  get mode() {
    return this.options.mode;
  }

  get demo() {
    return this.options.demo === true;
  }

  /** The one it started in. */
  get language() {
    return this.options.language;
  }

  /** Whether the learner is using it without touching the screen. */
  get handsFree() {
    const { hasMic, muted, mode } = this.state;
    return hasMic && !muted && mode === "conversation";
  }

  /** `session` itself is a layer too; other layers are the sheets over it. */
  listen(screen: Screen, run: RunCommand): () => void {
    return this.commands.listen(screen, run);
  }

  get screen(): Screen {
    return this.commands.screen ?? "session";
  }

  setHelpOpen(helpOpen: boolean): void {
    this.update({ helpOpen });
  }

  readonly getState = () => this.state;

  readonly subscribe = (subscriber: () => void) => {
    this.subscribers.add(subscriber);
    return () => void this.subscribers.delete(subscriber);
  };

  /** Call from a tap, which is what lets the browser play sound. */
  async start(): Promise<void> {
    const { api, microphone, player, createCaptions } = this.deps;
    this.update({ phase: "connecting", notice: undefined });
    player.unlock();
    // The demo must not ask for a permission it doesn't use.
    const opened = this.demo
      ? Promise.reject(new Error("No microphone in the demo"))
      : microphone.open({
          onStart: () => this.hear(),
          onAudio: (pcm) => this.captions?.audio(pcm),
          onEnd: () => this.finishHearing(),
        });
    const mic = opened.then(
      () => true,
      () => false,
    );
    let greeting: Turn;
    try {
      const { problemSlug, mode, language, demo } = this.options;
      const start = { problemSlug, mode, language, demo };
      const session = await api.createSession(start);
      this.sessionId = session.sessionId;
      greeting = session.tutor;
      this.startClock(session.secondsLeft);
    } catch (error) {
      await mic;
      await microphone.close().catch(() => undefined);
      this.update({ phase: "failed", notice: limitOf(error) });
      return;
    }
    const hasMic = await mic;
    if (this.left) return void microphone.close().catch(() => undefined);
    if (hasMic) {
      this.captions = createCaptions(this.sessionId, {
        onPartial: (caption, language) =>
          this.update({
            caption,
            heardLanguage: language ?? this.state.heardLanguage,
          }),
        onFinal: (text, language) => void this.heard(text, language),
        onError: (limit) => this.ready(limit ?? "captions_failed"),
      });
    }
    this.update({
      hasMic,
      turns: [greeting],
      notice: hasMic || this.demo ? undefined : "mic_blocked",
    });
    void this.addEnglish();
    await this.speak(greeting);
  }

  openCode(): void {
    if (this.state.phase !== "ready") return;
    this.update({ codeOpen: true, notice: undefined });
  }

  closeCode(): void {
    this.update({ codeOpen: false });
  }

  openTrace(code: string): void {
    if (this.state.phase !== "ended" && !this.interrupt()) return;
    this.update({ tracing: code, notice: undefined });
  }

  closeTrace(): void {
    this.update({ tracing: undefined });
  }

  /** Words for each step. None when that fails: the steps still show. */
  async explainTrace(code: string, { steps, problem }: Trace) {
    // Not the one last heard: a short command tells little about the language.
    const language = this.spokenLanguage;
    return this.deps.api
      .trace(this.sessionId, { code, language, steps, problem })
      .then(
        (said) => said.steps,
        () => [],
      );
  }

  readPhoto(photo: Blob): Promise<string> {
    return this.deps.api
      .readPhoto(this.sessionId, photo)
      .then(({ code }) => code);
  }

  /** Asks the tutor to check code. */
  async sendCode(code: string): Promise<void> {
    if (!code.trim() || !this.interrupt()) return;
    this.update({ codeOpen: false });
    await this.answer({ text: "Please check my code.", code });
  }

  setShowEnglish(showEnglish: boolean): void {
    this.update({ showEnglish });
    void this.addEnglish();
  }

  /** Takes typed words as if they were said. */
  async type(text: string, language?: LanguageCode): Promise<void> {
    if (!text.trim() || !this.interrupt()) return;
    this.update({ phase: "thinking" });
    await this.pauseMic();
    if (this.screen === "session") {
      await this.answer({ text: text.trim(), language });
    } else await this.sheetCommand(text.trim(), this.screen);
  }

  /** Counts from the next thing the tutor says. */
  setCanInterrupt(canInterrupt: boolean): void {
    this.update({ canInterrupt });
  }

  setMode(mode: ListenMode): void {
    if (this.state.phase === "hearing") return;
    this.deps.microphone.mode = mode;
    this.update({ mode, muted: false });
    if (this.state.phase === "ready") this.ready();
  }

  setMuted(muted: boolean): void {
    this.update({ muted });
    if (this.state.phase === "hearing" && muted) this.deps.microphone.release();
    else if (this.state.phase === "ready") this.ready();
  }

  /** The hold-to-talk button went down. */
  press(): void {
    if (this.state.phase === "ready" && this.state.mode === "hold") {
      this.deps.microphone.press();
    }
  }

  release(): void {
    if (this.state.mode === "hold") this.deps.microphone.release();
  }

  /** Cuts off whatever is being said. */
  stopPlaying(): void {
    this.deps.player.stop();
  }

  async replay(turn: Turn): Promise<void> {
    if (this.state.phase !== "ready" && this.state.phase !== "ended") return;
    await this.speak(turn);
  }

  /** Asks the tutor to wrap up now. */
  async finish(): Promise<void> {
    if (!this.interrupt()) return;
    this.update({ phase: "thinking", codeOpen: false, notice: undefined });
    await this.pauseMic();
    try {
      const { tutor, score } = await this.deps.api.finish(this.sessionId);
      this.wrappedUp = true;
      this.update({ turns: [...this.state.turns, tutor], score });
      void this.addEnglish();
      await this.speak(tutor);
    } catch (error) {
      this.failTurn(error);
    }
  }

  /** Leaves without a summary. */
  end(): void {
    if (this.left) return;
    this.left = true;
    clearTimeout(this.clock);
    this.deps.player.stop();
    this.captions?.close();
    this.deps.microphone.close().catch(() => undefined);
  }

  private hear(): void {
    if (this.state.phase === "speaking" && this.over) this.cutIn(this.over);
    else if (this.state.phase !== "ready") return;
    this.captions?.start();
    this.update({ phase: "hearing", caption: "", notice: undefined });
  }

  private cutIn({ audio, text }: { audio: string[]; text: string }): void {
    const { player } = this.deps;
    this.unsaid = { audio: audio.slice(player.finished), text };
    this.over = undefined;
    this.clip += 1; // so stopping it doesn't count as reaching the end
    player.stop();
  }

  private finishHearing(): void {
    if (this.state.phase !== "hearing") return;
    this.update({ phase: "thinking" });
    this.captions?.stop();
    void this.pauseMic();
  }

  private async heard(text: string, language?: string): Promise<void> {
    // The backend may end a very long utterance before the microphone does.
    void this.pauseMic();
    const { unsaid } = this;
    this.unsaid = undefined;
    if (unsaid && (!text || isEcho(text, unsaid.text))) {
      // Nobody cut in, so the tutor carries on from the same sentence.
      if (text) this.update({ canInterrupt: false, notice: "heard_itself" });
      this.update({ heardLanguage: this.spokenLanguage });
      await this.play(unsaid.audio, text ? undefined : unsaid.text);
    } else if (!text) this.ready("not_heard");
    else if (this.screen === "session") await this.answer({ text, language });
    else await this.sheetCommand(text, this.screen);
  }

  /** Over a sheet, nothing they say is an answer for the tutor. */
  private async sheetCommand(text: string, screen: Screen): Promise<void> {
    this.update({ phase: "thinking", caption: text });
    const { commands } = await this.deps.api
      .readCommands(text, screen)
      .catch(() => ({ commands: [] }));
    // A tap may have closed the sheet or started something meanwhile.
    if (this.left || this.state.phase !== "thinking") return;
    if (commands.length > 0) this.run(commands);
    else this.ready("not_understood");
  }

  private run(commands: Command[]): void {
    // Ready, so that a command can start the next thing.
    this.update({
      phase: "ready",
      caption: "",
      notice: undefined,
      helpOpen: false,
      heardLanguage: this.spokenLanguage,
    });
    const { clip } = this;
    const audio: string[] = [];
    let missed = false;
    for (const command of commands) {
      const reply = this.runOne(command);
      if (reply) audio.push(...(reply.audio ?? []));
      else missed = true;
    }
    if (this.state.phase !== "ready" || clip !== this.clip) return;
    if (audio.length > 0) void this.play(audio);
    else this.ready(missed ? "not_understood" : undefined);
  }

  /** Undefined when there is nothing to do it to right now. */
  private runOne(command: Command): Reply | void {
    const { player } = this.deps;
    switch (command.do) {
      case "help":
        this.update({ helpOpen: true });
        return {
          audio: [say.phrase(`help_${this.screen}`, this.spokenLanguage)],
        };
      case "slower":
      case "faster":
        player.changeRate(command.do);
        return { audio: this.lastSaid };
      case "repeat":
        return { audio: this.lastSaid };
      case "mute":
        this.setMuted(true);
        return {};
      default:
        return this.commands.run(command);
    }
  }

  /** The language the tutor last spoke, for what the app itself says. */
  get spokenLanguage(): LanguageCode {
    const last = this.state.turns.findLast(({ role }) => role === "tutor");
    return last?.language ?? this.options.language;
  }

  private async answer(said: {
    text: string;
    language?: string;
    code?: string;
  }): Promise<void> {
    const { text, language, code } = said;
    const spokenIn = (language ?? this.state.heardLanguage) as LanguageCode;
    this.update({
      phase: "thinking",
      caption: "",
      notice: undefined,
      heardLanguage: spokenIn,
      turns: [
        ...this.state.turns,
        { role: "learner", text, code, language: spokenIn, audio: [] },
      ],
    });
    try {
      const result = await this.deps.api.addTurn(this.sessionId, said);
      if ("commands" in result) {
        this.update({ turns: this.state.turns.slice(0, -1) });
        if (!this.left) this.run(result.commands);
        return;
      }
      const { learner, tutor, board, ended, score } = result;
      // The saved turn replaces the one shown while waiting.
      this.update({
        turns: [...this.state.turns.slice(0, -1), learner, tutor],
        // Not the learner's, who may have asked for another one.
        heardLanguage: tutor.language,
        board,
        score,
      });
      this.wrappedUp = ended;
      void this.addEnglish();
      await this.speak(tutor);
    } catch (error) {
      this.failTurn(error);
    }
  }

  private failTurn(error: unknown): void {
    const code = error instanceof ApiError ? error.code : undefined;
    // The tutor wrapped up, but its reply was lost on the way.
    if (code === "session_ended") this.wrappedUp = true;
    // Not asked again by itself, or a failure would repeat without end.
    this.state = { ...this.state, endsAt: undefined };
    this.ready(limitOf(error) ?? "tutor_failed");
  }

  private startClock(seconds?: number): void {
    if (seconds === undefined || this.left) return;
    this.update({ endsAt: performance.now() + seconds * 1000 });
    // Someone still talking gets to finish: `ready` checks the time as well.
    this.clock = setTimeout(() => {
      if (this.state.phase === "ready") void this.finish();
    }, seconds * 1000);
  }

  /**
   * Fills in subtitles that are missing. Extras like this never interrupt the
   * session: if one fails, the turn simply goes without it.
   */
  private async addEnglish(): Promise<void> {
    if (!this.state.showEnglish) return;
    const missing = this.state.turns.filter(
      (turn) => !turn.english && !turn.code && turn.language !== "en-IN",
    );
    await Promise.all(
      missing.map(async ({ index }) => {
        if (index === undefined) return;
        const result = await this.deps.api
          .english(this.sessionId, index)
          .catch(() => undefined);
        if (result) this.annotate(index, result);
      }),
    );
  }

  private annotate(index: number, fields: Pick<Turn, "english">): void {
    this.update({
      turns: this.state.turns.map((turn) =>
        turn.index === index ? { ...turn, ...fields } : turn,
      ),
    });
  }

  private speak({ audio, text }: Turn): Promise<void> {
    return this.play(audio, text);
  }

  /**
   * Speaks, with the microphone paused so it doesn't hear itself. Given the
   * tutor's words, the learner may cut in if they turned that on.
   */
  async play(audio: string[], text?: string): Promise<void> {
    if (this.left) return;
    const clip = (this.clip += 1);
    this.over = undefined;
    this.unsaid = undefined;
    this.lastSaid = audio;
    await this.pauseMic();
    if (clip !== this.clip || this.left) return;
    this.captions?.cancel();
    this.over = text && this.mayCutIn ? { audio, text } : undefined;
    this.update({
      phase: "speaking",
      caption: "",
      listeningOver: this.over !== undefined,
    });
    if (this.over) {
      // Without it they can still tap to stop.
      this.deps.microphone.resume(true).catch(() => undefined);
    }
    let notice = this.state.notice;
    try {
      await this.deps.player.play(audio);
    } catch {
      notice = "audio_failed";
    }
    if (clip === this.clip) this.ready(notice);
  }

  private get mayCutIn(): boolean {
    const { canInterrupt } = this.state;
    // The last words end the session, and a sheet is not a conversation.
    return (
      canInterrupt &&
      this.handsFree &&
      !this.wrappedUp &&
      this.screen === "session"
    );
  }

  /** Makes way for something the learner did while it listened or spoke. */
  private interrupt(): boolean {
    if (this.state.phase === "hearing") {
      this.captions?.cancel();
      this.update({ phase: "ready", caption: "" });
    } else if (this.state.phase === "speaking" && !this.wrappedUp) {
      this.clip += 1;
      this.over = undefined;
      this.deps.player.stop();
      this.update({ phase: "ready" });
    }
    return this.state.phase === "ready";
  }

  private ready(notice?: Notice): void {
    if (this.left) return;
    this.over = undefined;
    this.unsaid = undefined;
    if (this.wrappedUp) {
      clearTimeout(this.clock);
      this.update({ phase: "ended", caption: "", notice, endsAt: undefined });
      void this.pauseMic();
      return;
    }
    this.update({ phase: "ready", caption: "", notice });
    if (this.state.endsAt && performance.now() >= this.state.endsAt) {
      void this.finish();
      return;
    }
    if (!this.state.hasMic) return;
    if (this.state.muted) void this.pauseMic();
    else {
      this.deps.microphone.resume().catch(() => {
        this.update({ hasMic: false, notice: "mic_blocked" });
      });
    }
  }

  private async pauseMic(): Promise<void> {
    if (this.state.hasMic) {
      await this.deps.microphone.pause().catch(() => undefined);
    }
  }

  private update(change: Partial<VoiceState>): void {
    if (this.left) return;
    this.state = { ...this.state, ...change };
    for (const subscriber of this.subscribers) subscriber();
  }
}
