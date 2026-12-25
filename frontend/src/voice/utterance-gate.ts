export const SAMPLE_RATE = 16_000;

/** Audio kept from before speech is detected, so first syllables aren't cut. */
const PRE_ROLL_SAMPLES = SAMPLE_RATE * 0.4;
/** Sarvam suggests sending about 100 ms at a time. */
const CHUNK_SAMPLES = SAMPLE_RATE * 0.1;
/** Kept just under the backend's 30 second limit. */
const MAX_SAMPLES = SAMPLE_RATE * 29;

export interface UtteranceHandlers {
  onStart(): void;
  onAudio(pcm: ArrayBuffer): void;
  onEnd(): void;
}

/**
 * Decides which microphone frames belong to an utterance. Voice detection
 * reports speech in two steps: a possible start, then a confirmation (or a
 * misfire, such as a cough). Nothing is sent until it is confirmed, and then
 * everything since just before the possible start goes out at once.
 */
export class UtteranceGate {
  private held: Float32Array[] = [];
  private heldSamples = 0;
  private maybeSpeech = false;
  private open = false;
  private sentSamples = 0;

  constructor(private readonly handlers: UtteranceHandlers) {}

  frame(frame: Float32Array): void {
    this.held.push(frame);
    this.heldSamples += frame.length;
    if (this.open) {
      if (this.heldSamples >= CHUNK_SAMPLES) this.flush();
      if (this.sentSamples >= MAX_SAMPLES) this.end();
    } else if (!this.maybeSpeech) this.trim();
  }

  speechMaybe(): void {
    this.maybeSpeech = true;
  }

  misfire(): void {
    this.maybeSpeech = false;
  }

  /** Speech is confirmed, or the learner pressed the button. */
  begin(): void {
    if (this.open) return;
    this.open = true;
    this.sentSamples = 0;
    this.handlers.onStart();
    this.flush();
  }

  end(): void {
    if (!this.open) return;
    this.flush();
    this.reset();
    this.handlers.onEnd();
  }

  /** Forgets everything heard so far without ending an utterance. */
  reset(): void {
    this.open = false;
    this.maybeSpeech = false;
    this.held = [];
    this.heldSamples = 0;
  }

  private flush(): void {
    if (this.heldSamples === 0) return;
    this.handlers.onAudio(toPcm16(this.held, this.heldSamples));
    this.sentSamples += this.heldSamples;
    this.held = [];
    this.heldSamples = 0;
  }

  private trim(): void {
    while (this.heldSamples - this.held[0].length >= PRE_ROLL_SAMPLES) {
      this.heldSamples -= this.held.shift()!.length;
    }
  }
}

/** Converts samples between -1 and 1 to little-endian 16-bit PCM. */
export function toPcm16(frames: Float32Array[], samples: number): ArrayBuffer {
  const buffer = new ArrayBuffer(samples * 2);
  const view = new DataView(buffer);
  let offset = 0;
  for (const frame of frames) {
    for (const sample of frame) {
      const clamped = Math.max(-1, Math.min(1, sample));
      view.setInt16(offset, Math.round(clamped * 32767), true);
      offset += 2;
    }
  }
  return buffer;
}
