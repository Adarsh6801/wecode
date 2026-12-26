import type { Trace } from "./trace";

/** Python is about 14 MB, once. After that the browser has it cached. */
const LOAD_MS = 90_000;
const RUN_MS = 8_000;

type Message =
  { type: "ready" } | { type: "failed" } | { type: "done"; trace: Trace };

/**
 * Runs Python in a worker of its own, so code that never ends can be stopped.
 * Rejects only when Python itself could not be loaded.
 */
export function runCode(
  code: string,
  args: string,
  signal: AbortSignal,
): Promise<Trace> {
  return new Promise<Trace>((resolve, reject) => {
    const worker = new Worker("/trace/worker.js", { type: "module" });
    const fail = () => finish(() => reject(new Error("Python didn’t load")));
    let timer = setTimeout(fail, LOAD_MS);
    const finish = (settle: () => void) => {
      clearTimeout(timer);
      worker.terminate();
      settle();
    };
    signal.addEventListener("abort", fail, { once: true });
    worker.onerror = fail;
    worker.onmessage = ({ data }: MessageEvent<Message>) => {
      if (data.type === "failed") fail();
      else if (data.type === "done") finish(() => resolve(data.trace));
      else {
        clearTimeout(timer);
        const endless: Trace = { steps: [], problem: { kind: "endless" } };
        timer = setTimeout(() => finish(() => resolve(endless)), RUN_MS);
        worker.postMessage({ code, args });
      }
    };
  });
}
