import { API_URL } from "@/lib/api";

export interface CaptionHandlers {
  onPartial(text: string, language?: string): void;
  /** `text` is blank when nothing was heard. */
  onFinal(text: string, language?: string): void;
  onError(): void;
}

/** What a voice session needs to turn speech into text. */
export interface Captions {
  start(): void;
  audio(pcm: ArrayBuffer): void;
  stop(): void;
  close(): void;
}

type ServerMessage =
  | { type: "partial" | "final"; text: string; language?: string }
  | { type: "error" };

/** Longer than the backend needs, its own fallback included. */
const FINAL_TIMEOUT_MS = 40_000;

/** Live captions over the backend's WebSocket, reconnecting when needed. */
export class SocketCaptions implements Captions {
  private socket?: WebSocket;
  /** Messages waiting for the connection to open. */
  private queue: (string | ArrayBuffer)[] = [];
  private busy = false;
  private timer?: ReturnType<typeof setTimeout>;

  constructor(
    private readonly sessionId: string,
    private readonly handlers: CaptionHandlers,
  ) {
    this.open();
  }

  start(): void {
    this.busy = true;
    if (!this.socket) this.open();
    this.send(JSON.stringify({ type: "start" }));
  }

  audio(pcm: ArrayBuffer): void {
    if (this.busy) this.send(pcm);
  }

  stop(): void {
    if (!this.busy) return;
    this.send(JSON.stringify({ type: "stop" }));
    this.timer = setTimeout(() => this.fail(), FINAL_TIMEOUT_MS);
  }

  close(): void {
    this.settle();
    const { socket } = this;
    this.socket = undefined;
    socket?.close();
  }

  private open(): void {
    const url = new URL(`/api/sessions/${this.sessionId}/listen`, API_URL);
    url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
    const socket = new WebSocket(url);
    this.socket = socket;
    this.queue = [];
    socket.onopen = () => {
      for (const message of this.queue) socket.send(message);
      this.queue = [];
    };
    socket.onmessage = ({ data }: MessageEvent<string>) => {
      if (socket === this.socket)
        this.receive(JSON.parse(data) as ServerMessage);
    };
    socket.onclose = () => {
      if (socket !== this.socket) return;
      this.socket = undefined;
      if (this.busy) this.fail();
    };
  }

  private send(message: string | ArrayBuffer): void {
    if (this.socket?.readyState === WebSocket.OPEN) this.socket.send(message);
    else this.queue.push(message);
  }

  private receive(message: ServerMessage): void {
    if (!this.busy) return;
    if (message.type === "partial") {
      this.handlers.onPartial(message.text, message.language);
    } else if (message.type === "final") {
      this.settle();
      this.handlers.onFinal(message.text, message.language);
    } else this.fail();
  }

  private fail(): void {
    this.settle();
    this.handlers.onError();
  }

  private settle(): void {
    clearTimeout(this.timer);
    this.busy = false;
  }
}
