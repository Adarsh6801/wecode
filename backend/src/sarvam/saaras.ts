import { WebSocket } from 'ws';
import { BYTES_PER_SECOND, pcmToWav, SAMPLE_RATE } from '../speech/wav.js';
import type { LanguageCode } from '../languages/languages.js';
import { callSarvam, type SarvamOptions } from './http.js';
import { LESSON_TERMS } from './keyterms.js';

export interface ListenOptions {
  keyterms?: string[];
  /** What they most likely speak. Left out, Saaras works it out. */
  language?: LanguageCode;
}

export interface Transcript {
  text: string;
  /** The language Saaras heard, when it could tell. */
  language?: string;
}

/** The REST endpoint used as the fallback takes clips of up to 30 seconds. */
export const MAX_UTTERANCE_BYTES = 30 * BYTES_PER_SECOND;

/** Saaras drops any message with over 500 ms of audio, and suggests 100 ms. */
const CHUNK_BYTES = BYTES_PER_SECOND / 10;

/** Saaras closes a silent connection after 60 seconds. */
const PING_INTERVAL_MS = 20_000;

/** Speech to text with Saaras v4. */
export class Saaras {
  constructor(private readonly options: SarvamOptions) {}

  /** Transcribes a whole clip over REST. */
  async transcribe(
    pcm: Buffer,
    { keyterms = LESSON_TERMS, language }: ListenOptions = {},
  ): Promise<Transcript> {
    const form = new FormData();
    form.set(
      'file',
      new Blob([new Uint8Array(pcmToWav(pcm))], { type: 'audio/wav' }),
      'turn.wav',
    );
    form.set('model', 'saaras:v4');
    form.set('mode', 'codemix');
    form.set('language_code', language ?? 'unknown');
    form.set('keyterms', JSON.stringify(keyterms));
    const result = await callSarvam<{
      transcript: string;
      language_code: string | null;
    }>(this.options, '/speech-to-text', { body: form, timeoutMs: 15_000 });
    return {
      text: result.transcript.trim(),
      language: result.language_code ?? undefined,
    };
  }

  /** Opens a realtime connection for one learner. */
  listen(
    onPartial: (partial: Transcript) => void,
    options: ListenOptions = {},
  ): SaarasListener {
    const { keyterms = LESSON_TERMS, language } = options;
    const url = new URL('/speech-to-text-realtime/ws', this.options.baseUrl);
    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
    url.search = new URLSearchParams({
      model: 'saaras:v4',
      // Realtime has its own code for Odia.
      language_code: language === 'od-IN' ? 'or-IN' : (language ?? 'auto'),
      mode: 'codemix',
      stream_type: 'fast',
      // The browser finds where each phrase starts and ends, so silence is
      // never streamed and never billed.
      endpointing: 'manual',
      encoding: 'linear16',
      sample_rate: String(SAMPLE_RATE),
      keyterms: JSON.stringify(keyterms),
    }).toString();
    return new SaarasListener(
      () =>
        new WebSocket(url, {
          headers: { 'api-subscription-key': this.options.apiKey },
          handshakeTimeout: 5_000,
        }),
      (pcm) => this.transcribe(pcm, options),
      onPartial,
    );
  }
}

interface Utterance {
  chunks: Buffer[];
  bytes: number;
  finals: Transcript[];
  /** Set once the learner stops talking; called with what was heard. */
  settle?: () => void;
}

type ServerEvent =
  | { event: 'transcript.partial'; text: string; language?: string }
  | { event: 'transcript.final'; text: string; language?: string }
  | { event: 'error'; code: string; message: string; is_fatal: boolean }
  | { event: 'session.begin' | 'session.end' | 'pong' | 'config.updated' };

/**
 * Turns one learner's speech into text, an utterance at a time: `start`, any
 * number of `push` calls, then `stop`. Partials stream while they talk. The
 * audio is kept until the utterance ends, so if realtime fails at any point
 * the same clip goes to the REST endpoint and the learner notices nothing.
 */
export class SaarasListener {
  private socket?: WebSocket;
  private utterance?: Utterance;
  private ping?: NodeJS.Timeout;

  constructor(
    private readonly connect: () => WebSocket,
    private readonly transcribe: (pcm: Buffer) => Promise<Transcript>,
    private readonly onPartial: (partial: Transcript) => void,
    private readonly finalTimeoutMs = 3_000,
  ) {
    this.open();
  }

  get active(): boolean {
    return this.utterance !== undefined;
  }

  start(): void {
    this.utterance = { chunks: [], bytes: 0, finals: [] };
    if (!this.socket) this.open();
    this.send({ event: 'speech_start' });
  }

  /** Adds audio. Returns false once the utterance is as long as it may be. */
  push(pcm: Buffer): boolean {
    const { utterance } = this;
    if (!utterance || utterance.settle) return false;
    if (utterance.bytes + pcm.length > MAX_UTTERANCE_BYTES) return false;
    utterance.chunks.push(pcm);
    utterance.bytes += pcm.length;
    for (let start = 0; start < pcm.length; start += CHUNK_BYTES) {
      const chunk = pcm.subarray(start, start + CHUNK_BYTES);
      this.send({ event: 'audio_input', audio: chunk.toString('base64') });
    }
    return true;
  }

  async stop(): Promise<Transcript> {
    const { utterance } = this;
    if (!utterance || utterance.settle) return { text: '' };
    this.send({ event: 'speech_end' });
    const live = this.socket !== undefined;
    try {
      if (live) await this.waitForFinal(utterance);
      if (utterance.finals.length > 0) return joinFinals(utterance.finals);
      // A final that turns up later must not leak into the next utterance.
      this.drop();
      return await this.transcribe(Buffer.concat(utterance.chunks));
    } finally {
      this.utterance = undefined;
    }
  }

  close(): void {
    this.drop();
  }

  private waitForFinal(utterance: Utterance): Promise<void> {
    return new Promise((resolve) => {
      const timer = setTimeout(resolve, this.finalTimeoutMs);
      utterance.settle = () => {
        clearTimeout(timer);
        resolve();
      };
      if (utterance.finals.length > 0) utterance.settle();
    });
  }

  private open(): void {
    const socket = this.connect();
    this.socket = socket;
    const queued: string[] = [];
    this.queued = queued;
    socket.on('open', () => {
      for (const message of queued) socket.send(message);
      this.queued = undefined;
      this.ping = setInterval(
        () => this.send({ event: 'ping' }),
        PING_INTERVAL_MS,
      );
    });
    socket.on('message', (data) => {
      if (socket === this.socket) this.receive((data as Buffer).toString());
    });
    // 'close' always follows 'error', and does the cleaning up.
    socket.on('error', () => undefined);
    socket.on('close', () => {
      if (socket === this.socket) this.drop();
    });
  }

  /** Messages waiting for the connection to open. */
  private queued?: string[];

  private send(message: object): void {
    const data = JSON.stringify(message);
    if (this.queued) this.queued.push(data);
    else if (this.socket?.readyState === WebSocket.OPEN) this.socket.send(data);
  }

  private receive(data: string): void {
    const message = JSON.parse(data) as ServerEvent;
    const { utterance } = this;
    switch (message.event) {
      case 'transcript.partial':
        if (utterance) {
          this.onPartial({ text: message.text, language: message.language });
        }
        break;
      case 'transcript.final':
        utterance?.finals.push({
          text: message.text.trim(),
          language: message.language,
        });
        utterance?.settle?.();
        break;
      case 'error':
        if (message.is_fatal) this.drop();
        break;
      default:
    }
  }

  /** Forgets the connection; the next utterance opens a new one. */
  private drop(): void {
    clearInterval(this.ping);
    const { socket } = this;
    this.socket = undefined;
    this.queued = undefined;
    socket?.close();
    this.utterance?.settle?.();
  }
}

function joinFinals(finals: Transcript[]): Transcript {
  return {
    text: finals
      .map((final) => final.text)
      .filter(Boolean)
      .join(' '),
    language: finals.findLast((final) => final.language)?.language,
  };
}
