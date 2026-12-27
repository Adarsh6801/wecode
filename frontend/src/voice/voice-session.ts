import {
  ApiError,
  type Api,
  type Board,
  type Score,
  type SessionOptions,
  type Turn,
} from "@/lib/api";
import type { LanguageCode } from "@/lib/languages";
import type { Trace } from "@/trace/trace";
import type { CaptionHandlers, Captions } from "./captions";
import type { ListenMode, Microphone } from "./microphone";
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
  | "mic_blocked"
  | "captions_failed"
  | "tutor_failed"
  | "audio_failed"
  | "out_of_credits";

export interface VoiceState {
  phase: Phase;
  mode: ListenMode;
  muted: boolean;
  /** False when the learner has no microphone and types instead. */
  hasMic: boolean;
  /** The code sheet is open, so listening waits. */
  codeOpen: boolean;
  /** The code being traced. Listening waits for this too. */
  tracing?: string;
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

export interface VoiceDeps {
  api: Pick<
    Api,
    "createSession" | "addTurn" | "finish" | "english" | "readPhoto" | "trace"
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
export class VoiceSession {
  private state: VoiceState;
  private readonly subscribers = new Set<() => void>();
  private sessionId = "";
  private captions?: Captions;
  /** The learner has left. */
  private left = false;
  private wrappedUp = false;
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
      codeOpen: false,
      showEnglish: true,
      turns: [],
      caption: "",
      heardLanguage: options.language,
    };
  }

  get mode() {
    return this.options.mode;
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
    const mic = microphone
      .open({
        onStart: () => this.hear(),
        onAudio: (pcm) => this.captions?.audio(pcm),
        onEnd: () => this.finishHearing(),
      })
      .then(
        () => true,
        () => false,
      );
    let greeting: Turn;
    try {
      const session = await api.createSession(this.options);
      this.sessionId = session.sessionId;
      greeting = session.tutor;
      this.startClock(session.secondsLeft);
    } catch {
      await mic;
      await microphone.close().catch(() => undefined);
      this.update({ phase: "failed" });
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
        onFinal: (text, language) => this.heard(text, language),
        onError: () => this.ready("captions_failed"),
      });
    }
    this.update({
      hasMic,
      turns: [greeting],
      notice: hasMic ? undefined : "mic_blocked",
    });
    void this.addEnglish();
    await this.speak(greeting);
  }

  openCode(): void {
    if (this.state.phase !== "ready") return;
    this.update({ codeOpen: true, notice: undefined });
    void this.pauseMic();
  }

  closeCode(): void {
    this.update({ codeOpen: false });
    if (this.state.phase === "ready") this.ready();
  }

  openTrace(code: string): void {
    if (this.state.phase !== "ready" && this.state.phase !== "ended") return;
    this.update({ tracing: code, notice: undefined });
    void this.pauseMic();
  }

  closeTrace(): void {
    this.deps.player.stop();
    this.update({ tracing: undefined });
    if (this.state.phase === "ready") this.ready();
  }

  /** Words for each step. None when that fails: the steps still show. */
  async explainTrace(code: string, { steps, problem }: Trace) {
    const { heardLanguage: language } = this.state;
    return this.deps.api
      .trace(this.sessionId, { code, language, steps, problem })
      .then(
        (said) => said.steps,
        () => [],
      );
  }

  sayStep(audio?: string): void {
    this.deps.player.stop();
    if (!audio || this.state.tracing === undefined) return;
    this.deps.player.play([audio]).catch(() => undefined);
  }

  readPhoto(photo: Blob): Promise<string> {
    return this.deps.api
      .readPhoto(this.sessionId, photo)
      .then(({ code }) => code);
  }

  /** Asks the tutor to check code. */
  async sendCode(code: string): Promise<void> {
    if (this.state.phase !== "ready" || !code.trim()) return;
    this.update({ codeOpen: false });
    await this.answer({ text: "Please check my code.", code });
  }

  setShowEnglish(showEnglish: boolean): void {
    this.update({ showEnglish });
    void this.addEnglish();
  }

  /** Sends a typed answer, for when talking isn't possible. */
  async type(text: string): Promise<void> {
    if (this.state.phase !== "ready" || !text.trim()) return;
    await this.pauseMic();
    await this.answer({ text: text.trim() });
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

  /** Cuts the tutor off. */
  stopSpeaking(): void {
    this.deps.player.stop();
  }

  async replay(turn: Turn): Promise<void> {
    if (this.state.phase !== "ready" && this.state.phase !== "ended") return;
    await this.speak(turn);
  }

  /** Asks the tutor to wrap up now. */
  async finish(): Promise<void> {
    if (this.state.phase !== "ready") return;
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
    this.left = true;
    clearTimeout(this.clock);
    this.deps.player.stop();
    this.captions?.close();
    this.deps.microphone.close().catch(() => undefined);
  }

  private hear(): void {
    if (this.state.phase !== "ready") return;
    this.captions?.start();
    this.update({ phase: "hearing", caption: "", notice: undefined });
  }

  private finishHearing(): void {
    if (this.state.phase !== "hearing") return;
    this.update({ phase: "thinking" });
    this.captions?.stop();
    void this.pauseMic();
  }

  private heard(text: string, language?: string): void {
    // The backend may end a very long utterance before the microphone does.
    void this.pauseMic();
    if (text) void this.answer({ text, language });
    else this.ready("not_heard");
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
      const { learner, tutor, board, ended, score } =
        await this.deps.api.addTurn(this.sessionId, said);
      // The saved turn replaces the one shown while waiting.
      this.update({
        turns: [...this.state.turns.slice(0, -1), learner, tutor],
        heardLanguage: learner.language,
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
    this.ready(code === "out_of_credits" ? code : "tutor_failed");
  }

  private startClock(seconds?: number): void {
    if (seconds === undefined || this.left) return;
    this.update({ endsAt: performance.now() + seconds * 1000 });
    // Someone still talking gets to finish: `ready` checks the time as well.
    this.clock = setTimeout(() => void this.finish(), seconds * 1000);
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

  private async speak(turn: Turn): Promise<void> {
    if (this.left) return;
    // Paused while the tutor talks, so it doesn't hear itself.
    await this.pauseMic();
    this.update({ phase: "speaking" });
    try {
      await this.deps.player.play(turn.audio);
      this.ready(this.state.notice);
    } catch {
      this.ready("audio_failed");
    }
  }

  private ready(notice?: Notice): void {
    if (this.left) return;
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
    const { muted, codeOpen, tracing } = this.state;
    if (muted || codeOpen || tracing !== undefined) void this.pauseMic();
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
