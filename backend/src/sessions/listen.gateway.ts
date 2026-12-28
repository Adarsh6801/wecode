import type { IncomingMessage, Server } from 'node:http';
import type { Duplex } from 'node:stream';
import {
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnApplicationShutdown,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpAdapterHost } from '@nestjs/core';
import { WebSocketServer, type WebSocket } from 'ws';
import type { Env } from '../config/env.js';
import { LANGUAGE_CODES } from '../languages/languages.js';
import { COMMAND_TERMS } from '../sarvam/keyterms.js';
import { Saaras, type ListenOptions } from '../sarvam/saaras.js';
import {
  UsageService,
  visitorOf,
  type LimitCode,
} from '../usage/usage.service.js';
import { SessionsService } from './sessions.service.js';

const PATH = /^\/api\/sessions\/([0-9a-f-]{36})\/listen$/;
/**
 * Outside a session, where the learner gives the app commands. They are too
 * short to tell the language from, so ?language= says what to expect.
 */
const COMMANDS_PATH = '/api/listen';

/** What the browser may send as text; audio arrives as binary frames. */
type ClientMessage = { type: 'start' } | { type: 'stop' };

export type ListenMessage =
  | { type: 'partial' | 'final'; text: string; language?: string }
  | { type: 'error'; code?: LimitCode };

/**
 * Live captions: /api/sessions/:id/listen, or /api/listen for commands.
 * The browser sends `start`, then binary frames of 16 kHz mono 16-bit PCM, then
 * `stop`, and gets partials followed by one final (blank if nothing was heard)
 * or an error.
 *
 * This uses the `ws` server directly because Nest's gateways can't take the
 * session id from the path, or refuse the connection before it opens.
 */
@Injectable()
export class ListenGateway
  implements OnApplicationBootstrap, OnApplicationShutdown
{
  private readonly logger = new Logger(ListenGateway.name);
  private readonly server = new WebSocketServer({
    noServer: true,
    maxPayload: 64 * 1024,
  });

  constructor(
    private readonly host: HttpAdapterHost,
    private readonly config: ConfigService<Env, true>,
    private readonly sessions: SessionsService,
    private readonly saaras: Saaras,
    private readonly usage: UsageService,
  ) {}

  onApplicationBootstrap() {
    const http = this.host.httpAdapter.getHttpServer() as Server;
    http.on(
      'upgrade',
      (request: IncomingMessage, socket: Duplex, head: Buffer) => {
        this.accept(request, socket, head).catch((error: unknown) => {
          this.logger.error(error);
          socket.destroy();
        });
      },
    );
  }

  onApplicationShutdown() {
    for (const client of this.server.clients) client.terminate();
    this.server.close();
  }

  private async accept(request: IncomingMessage, socket: Duplex, head: Buffer) {
    // Without a listener, a client that vanishes here would crash the process.
    const ignore = () => undefined;
    socket.on('error', ignore);
    const { pathname, searchParams } = new URL(
      request.url ?? '',
      'http://localhost',
    );
    const id = PATH.exec(pathname)?.[1];
    const forCommands = pathname === COMMANDS_PATH;
    const language = LANGUAGE_CODES.find(
      (code) => code === searchParams.get('language'),
    );
    const { origin } = request.headers;
    const allowed = this.config.get('CORS_ORIGINS', { infer: true });
    // CORS does not cover WebSockets, so the origin is checked here.
    if (origin && !allowed.includes(origin))
      return refuse(socket, '403 Forbidden');
    if (!forCommands && !(id && (await this.sessions.exists(id)))) {
      return refuse(socket, '404 Not Found');
    }
    socket.off('error', ignore);
    this.server.handleUpgrade(request, socket, head, (client) =>
      this.serve(
        client,
        visitorOf(request),
        forCommands ? { keyterms: COMMAND_TERMS, language } : {},
      ),
    );
  }

  private serve(client: WebSocket, visitor: string, options: ListenOptions) {
    const send = (message: ListenMessage) => {
      if (client.readyState === client.OPEN)
        client.send(JSON.stringify(message));
    };
    const listener = this.saaras.listen(
      ({ text, language }) => send({ type: 'partial', text, language }),
      options,
    );
    let finishing = false;

    const finish = async () => {
      if (finishing || !listener.active) return;
      finishing = true;
      try {
        const { text, language } = await listener.stop();
        send({ type: 'final', text, language });
      } catch (error) {
        this.logger.error(error);
        send({ type: 'error' });
      } finally {
        finishing = false;
      }
    };

    client.on('message', (data: Buffer, isBinary) => {
      if (isBinary) {
        // Too long: answer what was said so far instead of dropping it.
        if (listener.active && !finishing && !listener.push(data))
          void finish();
        return;
      }
      const message = parse(data);
      if (message?.type === 'start' && !listener.active) {
        const code = this.usage.count(visitor);
        if (code) send({ type: 'error', code });
        else listener.start();
      } else if (message?.type === 'stop') void finish();
    });
    client.on('error', () => undefined);
    client.on('close', () => listener.close());
  }
}

function parse(data: Buffer): ClientMessage | undefined {
  try {
    return JSON.parse(data.toString()) as ClientMessage;
  } catch {
    return undefined;
  }
}

function refuse(socket: Duplex, status: string) {
  socket.end(`HTTP/1.1 ${status}\r\nConnection: close\r\n\r\n`);
}
