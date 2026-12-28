import { API_URL, type Limit } from "@/lib/api";

export interface CaptionHandlers {
  onPartial(text: string, language?: string): void;
  /** `text` is blank when nothing was heard. */
  onFinal(text: string, language?: string): void;
  /** Says which limit was reached, if that is why. */
  onError(limit?: Limit): void;
}

/** What a voice session needs to turn speech into text. */
export interface Captions {
  start(): void;
  audio(pcm: ArrayBuffer): void;
  stop(): void;
  /** Forgets what is being said. Nothing more is heard from it. */
  cancel(): void;
  close(): void;
}

type ServerMessage =
  | { type: "partial" | "final"; text: string; language?: string }
  | { type: "error"; code?: Limit };

/** Longer than the backend needs, its own fallback included. */
const FINAL_TIMEOUT_MS = 40_000;

/** Live captions over the backend's WebSocket, reconnecting when needed. */
export class SocketCaptions implements Captions {
  private socket?: WebSocket;
  private openPath = "";
  /** Messages waiting for the connection to open. */
  private queue: (string | ArrayBuffer)[] = [];
  private busy = false;
  private timer?: ReturnType<typeof setTimeout>;

  constructor(
    /** The backend's path to listen on, which may change between turns. */
    private readonly path: () => string,
    private readonly handlers: CaptionHandlers,
  ) {
    this.open();
  }

  start(): void {
    this.busy = true;
    if (!this.socket || this.path() !== this.openPath) {
      this.socket?.close();
      this.open();
    }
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

  cancel(): void {
    if (!this.busy) return;
    // The server would still answer, so a new connection is the clean way.
    this.close();
    this.open();
  }

  close(): void {
    this.settle();
    const { socket } = this;
    this.socket = undefined;
    socket?.close();
  }

  private open(): void {
    this.openPath = this.path();
    const url = new URL(this.openPath, API_URL);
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
    if (message.type === "error") this.fail(message.code);
    else if (message.type === "partial") {
      this.handlers.onPartial(message.text, message.language);
    } else {
      this.settle();
      this.handlers.onFinal(message.text, message.language);
    }
  }

  private fail(limit?: Limit): void {
    this.settle();
    this.handlers.onError(limit);
  }

  private settle(): void {
    clearTimeout(this.timer);
    this.busy = false;
  }
}
