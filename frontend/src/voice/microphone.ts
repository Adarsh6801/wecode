import type { MicVAD } from "@ricky0123/vad-web";
import { UtteranceGate, type UtteranceHandlers } from "./utterance-gate";

/** Conversation mode listens by itself; hold mode waits for the button. */
export type ListenMode = "conversation" | "hold";

/** What a voice session needs from a microphone. */
export interface Microphone {
  mode: ListenMode;
  open(handlers: UtteranceHandlers): Promise<void>;
  resume(): Promise<void>;
  pause(): Promise<void>;
  press(): void;
  release(): void;
  close(): Promise<void>;
}

interface Opened {
  vad: MicVAD;
  stream: MediaStream;
}

/**
 * The real microphone, with voice detection (Silero) running on the device.
 * The whole app shares one, so moving between the screens and a session
 * neither loads the detector again nor asks for permission again.
 */
export class BrowserMicrophone implements Microphone {
  mode: ListenMode = "conversation";
  private gate?: UtteranceGate;
  private opened?: Promise<Opened>;

  /** Once open, only changes who hears it. */
  async open(handlers: UtteranceHandlers): Promise<void> {
    this.gate = new UtteranceGate(handlers);
    this.opened ??= this.load();
    const { opened } = this;
    try {
      await opened;
    } catch (error) {
      if (this.opened === opened) this.opened = undefined;
      throw error;
    }
  }

  async resume(): Promise<void> {
    this.gate?.reset();
    await (await this.opened)?.vad.start();
  }

  async pause(): Promise<void> {
    this.gate?.reset();
    await (await this.opened)?.vad.pause();
  }

  press(): void {
    this.gate?.begin();
  }

  release(): void {
    this.gate?.end();
  }

  async close(): Promise<void> {
    this.gate?.reset();
    const { opened } = this;
    this.opened = undefined;
    const open = await opened;
    try {
      await open?.vad.destroy();
    } finally {
      for (const track of open?.stream.getTracks() ?? []) track.stop();
    }
  }

  private async load(): Promise<Opened> {
    // Asked for first, so the prompt appears without waiting for the model.
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });
    try {
      const { MicVAD } = await import("@ricky0123/vad-web");
      const automatic = (action: () => void) => () => {
        if (this.mode === "conversation") action();
      };
      const vad = await MicVAD.new({
        model: "v5",
        baseAssetPath: "/vad/",
        onnxWASMBasePath: "/vad/",
        startOnLoad: false,
        minSpeechMs: 250,
        // How long a pause ends a turn: long enough to think mid-sentence.
        redemptionMs: 900,
        ortConfig: (ort) => {
          ort.env.logLevel = "error";
          // More threads need cross-origin isolation, and one is fast enough.
          ort.env.wasm.numThreads = 1;
        },
        getStream: async () => stream,
        // Keep the stream between turns, so the browser doesn't ask again.
        pauseStream: async () => undefined,
        resumeStream: async () => stream,
        onFrameProcessed: (_, frame) => this.gate?.frame(frame),
        onSpeechStart: automatic(() => this.gate?.speechMaybe()),
        onVADMisfire: automatic(() => this.gate?.misfire()),
        onSpeechRealStart: automatic(() => this.gate?.begin()),
        onSpeechEnd: automatic(() => this.gate?.end()),
      });
      return { vad, stream };
    } catch (error) {
      for (const track of stream.getTracks()) track.stop();
      throw error;
    }
  }
}

/** Lends the app's microphone to a session, which can't turn it off. */
export function lend(microphone: Microphone): Microphone {
  return {
    get mode() {
      return microphone.mode;
    },
    set mode(mode) {
      microphone.mode = mode;
    },
    open: (handlers) => microphone.open(handlers),
    resume: () => microphone.resume(),
    pause: () => microphone.pause(),
    press: () => microphone.press(),
    release: () => microphone.release(),
    close: () => microphone.pause(),
  };
}
