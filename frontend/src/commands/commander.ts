import { limitOf, type Api, type Limit } from "@/lib/api";
import type { LanguageCode } from "@/lib/languages";
import type { CaptionHandlers, Captions } from "@/voice/captions";
import type { Microphone } from "@/voice/microphone";
import type { Player } from "@/voice/player";
import {
  CommandRouter,
  type Command,
  type Reply,
  type RunCommand,
  type Screen,
  type Voice,
} from "./commands";
import { say } from "./say";

export interface CommanderState {
  /** Listening between commands. Off until the learner taps the microphone. */
  on: boolean;
  phase: "idle" | "starting" | "hearing" | "thinking" | "speaking";
  /** What they are saying, and then what was heard. */
  caption: string;
  /** What the app just did. */
  did?: string;
  notice?: "mic_blocked" | "not_understood" | "failed" | Limit;
  helpOpen: boolean;
  screen?: Screen;
}

export interface CommanderDeps {
  api: Pick<Api, "readCommands">;
  microphone: Microphone;
  player: Player;
  createCaptions(handlers: CaptionHandlers): Captions;
  /** The language to speak. */
  language(): LanguageCode;
}

/**
 * Runs the app by voice on every screen outside a session: listen, find the
 * commands, let the screen carry them out, speak, listen again.
 */
export class Commander implements Voice {
  private state: CommanderState = {
    on: false,
    phase: "idle",
    caption: "",
    helpOpen: false,
  };
  private readonly subscribers = new Set<() => void>();
  private readonly router = new CommandRouter();
  private captions?: Captions;
  private misses = 0;
  private lastSaid: string[] = [];
  /** Goes up with each clip and each time listening is turned on or off. */
  private turn = 0;

  constructor(private readonly deps: CommanderDeps) {}

  get handsFree() {
    return this.state.on;
  }

  readonly getState = () => this.state;

  readonly subscribe = (subscriber: () => void) => {
    this.subscribers.add(subscriber);
    return () => void this.subscribers.delete(subscriber);
  };

  listen(screen: Screen, run: RunCommand): () => void {
    const stop = this.router.listen(screen, run);
    this.update({ screen: this.router.screen });
    return () => {
      stop();
      this.update({ screen: this.router.screen });
    };
  }

  /** The first time, call from a tap, so the browser allows sound. */
  async turnOn(): Promise<void> {
    if (this.state.on) return;
    const { microphone, player, createCaptions } = this.deps;
    const turn = (this.turn += 1);
    player.unlock();
    this.update({
      on: true,
      phase: "starting",
      caption: "",
      notice: undefined,
    });
    try {
      microphone.mode = "conversation";
      await microphone.open({
        onStart: () => this.hear(),
        onAudio: (pcm) => this.captions?.audio(pcm),
        onEnd: () => this.finishHearing(),
      });
    } catch {
      if (turn !== this.turn) return;
      this.update({ on: false, phase: "idle", notice: "mic_blocked" });
      return;
    }
    if (turn !== this.turn) return;
    this.captions = createCaptions({
      onPartial: (caption) => this.update({ caption }),
      onFinal: (text) => void this.heard(text),
      onError: (limit) => this.ready(limit ?? "failed"),
    });
    this.ready();
  }

  /** Stops listening and lets go of the microphone. */
  turnOff(): void {
    this.handOver();
    this.deps.microphone.close().catch(() => undefined);
  }

  /** Stops listening, but leaves the microphone open for a session. */
  handOver(): void {
    this.turn += 1;
    this.deps.player.stop();
    this.captions?.close();
    this.captions = undefined;
    this.update({
      on: false,
      phase: "idle",
      caption: "",
      did: undefined,
      notice: undefined,
      helpOpen: false,
    });
  }

  setHelpOpen(helpOpen: boolean): void {
    this.update({ helpOpen });
  }

  /** Speaks, with the microphone paused so it doesn't hear itself. */
  async play(audio: string[]): Promise<void> {
    const turn = (this.turn += 1);
    this.lastSaid = audio;
    await this.pauseMic();
    if (turn !== this.turn) return;
    this.captions?.cancel();
    this.update({ phase: "speaking", caption: "" });
    // Everything said here is on screen too, so without sound it still works.
    await this.deps.player.play(audio).catch(() => undefined);
    if (turn === this.turn) this.ready(this.state.notice);
  }

  stopPlaying(): void {
    this.deps.player.stop();
  }

  /** Does what the words ask for, whether spoken or tapped as a suggestion. */
  async heard(text: string): Promise<void> {
    const { screen } = this.router;
    if (!text || !screen) return this.ready();
    const turn = (this.turn += 1);
    this.update({ phase: "thinking", caption: text });
    await this.pauseMic();
    let found: { commands: Command[] };
    try {
      found = await this.deps.api.readCommands(text, screen);
    } catch (error) {
      if (turn === this.turn) this.ready(limitOf(error) ?? "failed");
      return;
    }
    if (turn !== this.turn) return;
    if (found.commands.length === 0) return this.miss();
    this.misses = 0;
    this.update({
      phase: "idle",
      caption: "",
      helpOpen: false,
      did: undefined,
      notice: undefined,
    });
    const audio: string[] = [];
    for (const command of found.commands) {
      const reply = this.run(command);
      if (reply?.did) this.update({ did: reply.did });
      audio.push(...(reply?.audio ?? []));
    }
    // A command may have started a session, or something that speaks.
    if (turn !== this.turn) return;
    if (audio.length > 0) await this.play(audio);
    else this.ready();
  }

  private run(command: Command): Reply | void {
    const { player, language } = this.deps;
    switch (command.do) {
      case "help":
        return this.help();
      case "repeat":
        return { audio: this.lastSaid };
      case "slower":
      case "faster":
        player.changeRate(command.do);
        return {
          did: command.do === "slower" ? "Speaking slower" : "Speaking faster",
          audio: this.lastSaid,
        };
      case "mute":
        this.turnOff();
        return;
      default:
        return (
          this.router.run(command) ??
            // Read correctly, but there is nothing to do it to right now.
            { audio: [say.phrase("not_understood", language())] }
        );
    }
  }

  private help(): Reply {
    this.update({ helpOpen: true });
    const { screen } = this.router;
    if (!screen) return {};
    return { audio: [say.phrase(`help_${screen}`, this.deps.language())] };
  }

  private miss(): void {
    this.misses += 1;
    this.update({ caption: "", did: undefined, notice: "not_understood" });
    if (this.misses > 1) {
      // Said once is enough: the room may just be noisy.
      this.update({ helpOpen: true });
      this.ready("not_understood");
    } else {
      void this.play([say.phrase("not_understood", this.deps.language())]);
    }
  }

  private hear(): void {
    if (!this.state.on || this.state.phase !== "idle") return;
    this.captions?.start();
    this.update({ phase: "hearing", caption: "", notice: undefined });
  }

  private finishHearing(): void {
    if (this.state.phase !== "hearing") return;
    this.update({ phase: "thinking" });
    this.captions?.stop();
    void this.pauseMic();
  }

  private ready(notice?: CommanderState["notice"]): void {
    this.update({ phase: "idle", caption: "", notice });
    if (!this.state.on) return;
    this.deps.microphone.resume().catch(() => {
      this.update({ on: false, notice: "mic_blocked" });
    });
  }

  private async pauseMic(): Promise<void> {
    if (this.state.on) {
      await this.deps.microphone.pause().catch(() => undefined);
    }
  }

  private update(change: Partial<CommanderState>): void {
    this.state = { ...this.state, ...change };
    for (const subscriber of this.subscribers) subscriber();
  }
}
