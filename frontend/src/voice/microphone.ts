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

/** The real microphone, with voice detection (Silero) running on the device. */
export class BrowserMicrophone implements Microphone {
  mode: ListenMode = "conversation";
  private vad?: MicVAD;
  private gate?: UtteranceGate;
  private stream?: MediaStream;

  async open(handlers: UtteranceHandlers): Promise<void> {
    const gate = new UtteranceGate(handlers);
    this.gate = gate;
    // Asked for first, so the prompt appears without waiting for the model.
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });
    this.stream = stream;
    const { MicVAD } = await import("@ricky0123/vad-web");
    const automatic = (action: () => void) => () => {
      if (this.mode === "conversation") action();
    };
    this.vad = await MicVAD.new({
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
      onFrameProcessed: (_, frame) => gate.frame(frame),
      onSpeechStart: automatic(() => gate.speechMaybe()),
      onVADMisfire: automatic(() => gate.misfire()),
      onSpeechRealStart: automatic(() => gate.begin()),
      onSpeechEnd: automatic(() => gate.end()),
    });
  }

  async resume(): Promise<void> {
    this.gate?.reset();
    await this.vad?.start();
  }

  async pause(): Promise<void> {
    this.gate?.reset();
    await this.vad?.pause();
  }

  press(): void {
    this.gate?.begin();
  }

  release(): void {
    this.gate?.end();
  }

  async close(): Promise<void> {
    this.gate?.reset();
    try {
      await this.vad?.destroy();
    } finally {
      for (const track of this.stream?.getTracks() ?? []) track.stop();
    }
  }
}
