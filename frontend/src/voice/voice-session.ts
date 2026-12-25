import { ApiError, type Api, type Turn } from "@/lib/api";
import type { LanguageCode } from "@/lib/languages";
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
  turns: Turn[];
  /** What the learner is saying right now. */
  caption: string;
  /** The language last heard, for the chip. */
  heardLanguage: string;
  notice?: Notice;
}

export interface VoiceDeps {
  api: Api;
  microphone: Microphone;
  player: Player;
  createCaptions(sessionId: string, handlers: CaptionHandlers): Captions;
}

/**
 * One spoken session: listen, caption, ask the tutor, speak the reply, listen
 * again. Holds no React or browser code, so it is tested with fakes.
 */
export class VoiceSession {
  private state: VoiceState;
  private readonly subscribers = new Set<() => void>();
  private sessionId = "";
  private captions?: Captions;
  private ended = false;

  constructor(
    private readonly deps: VoiceDeps,
    private readonly language: LanguageCode,
  ) {
    this.state = {
      phase: "connecting",
      mode: "conversation",
      muted: false,
      hasMic: true,
      turns: [],
      caption: "",
      heardLanguage: language,
    };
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
      const session = await api.createSession(this.language);
      this.sessionId = session.sessionId;
      greeting = session.tutor;
    } catch {
      await mic;
      await microphone.close().catch(() => undefined);
      this.update({ phase: "failed" });
      return;
    }
    const hasMic = await mic;
    if (this.ended) return void microphone.close().catch(() => undefined);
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
    await this.speak(greeting);
  }

  /** Sends a typed answer, for when talking isn't possible. */
  async type(text: string): Promise<void> {
    if (this.state.phase !== "ready" || !text.trim()) return;
    await this.pauseMic();
    await this.answer(text.trim());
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
    if (this.state.phase !== "ready") return;
    await this.speak(turn);
  }

  end(): void {
    this.ended = true;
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
    if (text) void this.answer(text, language);
    else this.ready("not_heard");
  }

  private async answer(text: string, language?: string): Promise<void> {
    const spokenIn = (language ?? this.state.heardLanguage) as LanguageCode;
    this.update({
      phase: "thinking",
      caption: "",
      notice: undefined,
      heardLanguage: spokenIn,
      turns: [
        ...this.state.turns,
        { role: "learner", text, language: spokenIn, audio: [] },
      ],
    });
    try {
      const { tutor } = await this.deps.api.addTurn(
        this.sessionId,
        text,
        language,
      );
      this.update({ turns: [...this.state.turns, tutor] });
      await this.speak(tutor);
    } catch (error) {
      const outOfCredits =
        error instanceof ApiError && error.code === "out_of_credits";
      this.ready(outOfCredits ? "out_of_credits" : "tutor_failed");
    }
  }

  private async speak(turn: Turn): Promise<void> {
    if (this.ended) return;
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
    if (this.ended) return;
    this.update({ phase: "ready", caption: "", notice });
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
    if (this.ended) return;
    this.state = { ...this.state, ...change };
    for (const subscriber of this.subscribers) subscriber();
  }
}
