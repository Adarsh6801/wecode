import { API_URL } from "@/lib/api";

/** What a voice session needs to speak. */
export interface Player {
  /** Must be called from a tap: browsers block sound until then. */
  unlock(): void;
  /** Plays clips in order. Resolves when done or stopped. */
  play(paths: string[]): Promise<void>;
  stop(): void;
}

const SILENCE =
  "data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQIAAAAAAA==";

export class AudioPlayer implements Player {
  /** One element for everything: iOS unlocks elements one at a time. */
  private readonly element = new Audio();
  private abort?: AbortController;

  unlock(): void {
    this.element.src = SILENCE;
    this.element.play().catch(() => undefined);
  }

  async play(paths: string[]): Promise<void> {
    this.stop();
    const abort = new AbortController();
    this.abort = abort;
    // All requested now, so later sentences are ready when their turn comes.
    const clips = paths.map((path) => load(path, abort.signal));
    for (const clip of clips) clip.catch(() => undefined);
    try {
      for (const clip of clips) {
        await this.playClip(await clip, abort.signal);
        if (abort.signal.aborted) return;
      }
    } catch (error) {
      if (!abort.signal.aborted) throw error;
    } finally {
      abort.abort();
    }
  }

  stop(): void {
    this.abort?.abort();
    this.element.pause();
  }

  private async playClip(clip: Blob, signal: AbortSignal): Promise<void> {
    if (signal.aborted) return;
    const { element } = this;
    const url = URL.createObjectURL(clip);
    const listeners = new AbortController();
    try {
      const finished = new Promise<void>((resolve, reject) => {
        const options = { signal: listeners.signal };
        element.addEventListener("ended", () => resolve(), options);
        element.addEventListener(
          "error",
          () => reject(new Error("The audio could not be played")),
          options,
        );
        signal.addEventListener("abort", () => resolve(), options);
      });
      element.src = url;
      await Promise.all([element.play(), finished]);
    } finally {
      listeners.abort();
      URL.revokeObjectURL(url);
    }
  }
}

async function load(path: string, signal: AbortSignal): Promise<Blob> {
  const response = await fetch(API_URL + path, { signal });
  if (!response.ok) throw new Error(`Audio request failed: ${response.status}`);
  return response.blob();
}
