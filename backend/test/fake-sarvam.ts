/**
 * A stand-in for api.sarvam.ai, for tests and for working offline. It follows
 * the documented message shapes but does no real recognition: it always hears
 * the same mixed Tamil and English sentence. Run it with `npm run fake:sarvam`.
 */
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { pathToFileURL } from 'node:url';
import { WebSocketServer } from 'ws';

export const HEARD = 'array-la oru loop podanum, every pair-ஐயும் check பண்ணுவேன்';
export const REPLY =
  'சரி, அது work ஆகும். ஆனா list பெருசா இருந்தா slow. வேற எப்படி பண்ணலாம்?';

export const ENGLISH = 'Right, that works, but it is slow for a big list.';
export const CODE = 'def two_sum(nums, target):\n    seen = {}';

/** Like the real service, audio messages over 500 ms are dropped. */
const MAX_CHUNK_BYTES = 16_000;

export interface FakeSarvam {
  url: string;
  /** What the backend sent, for assertions. */
  requests: { path: string; key?: string; body: string }[];
  audioBytes: number;
  /** Switches that make parts of the service fail. */
  fail: {
    realtime?: 'refuse' | 'silent' | 'drop';
    chat?: number;
    speech?: number;
    judge?: number;
    translate?: number;
  };
  /** What the tutor says next, before going back to REPLY. */
  replies: string[];
  /** The whiteboard commands 105B hears next, before hearing none. */
  boards: { actions: object[]; only_commands: boolean }[];
  /** The app commands 105B hears next, before hearing none. */
  commands: object[][];
  /** What Prism answers. */
  judgement: {
    verdict: string;
    confidence?: number;
    idea?: boolean;
    complexity?: boolean;
    wants?: string;
  };
  close(): Promise<void>;
}

export async function startFakeSarvam(port = 0): Promise<FakeSarvam> {
  const fake: FakeSarvam = {
    url: '',
    requests: [],
    audioBytes: 0,
    fail: {},
    replies: [],
    boards: [],
    commands: [],
    judgement: { verdict: 'partly' },
    close: () =>
      new Promise((resolve) => {
        for (const client of sockets.clients) client.terminate();
        http.close(() => resolve());
        http.closeAllConnections();
      }),
  };

  const http: Server = createServer((request, response) => {
    const chunks: Buffer[] = [];
    request.on('data', (chunk: Buffer) => chunks.push(chunk));
    request.on('end', () => {
      const path = request.url ?? '';
      fake.requests.push({
        path,
        key: request.headers['api-subscription-key'] as string | undefined,
        body: Buffer.concat(chunks).toString('utf8'),
      });
      const send = (status: number, body: object) => {
        response.writeHead(status, { 'content-type': 'application/json' });
        response.end(JSON.stringify(body));
      };
      if (path === '/speech-to-text') {
        send(200, {
          request_id: 'fake',
          transcript: HEARD,
          language_code: 'ta-IN',
        });
      } else if (path === '/v2/chat/completions') {
        const { body } = fake.requests.at(-1)!;
        const answer = (content: string) =>
          send(200, {
            choices: [{ message: { role: 'assistant', content } }],
          });
        if (body.includes('"name":"app_commands"')) {
          fake.requests.pop();
          answer(JSON.stringify({ commands: fake.commands.shift() ?? [] }));
        } else if (body.includes('"name":"whiteboard"')) {
          fake.requests.pop(); // so tests see the tutor's own requests
          answer(
            JSON.stringify(
              fake.boards.shift() ?? { actions: [], only_commands: false },
            ),
          );
        } else if (fake.fail.chat)
          send(fake.fail.chat, { error: { message: 'fake' } });
        else answer(fake.replies.shift() ?? REPLY);
      } else if (path === '/text-to-speech') {
        if (fake.fail.speech)
          send(fake.fail.speech, { error: { message: 'fake' } });
        else
          send(200, {
            request_id: 'fake',
            audios: [tone().toString('base64')],
          });
      } else if (path === '/v2/systemone') {
        const { verdict, confidence, idea, complexity, wants } = fake.judgement;
        if (fake.fail.judge) send(fake.fail.judge, { error: {} });
        else {
          send(200, {
            answers: {
              verdict: { choice: verdict, confidence: confidence ?? 0.9 },
              idea: { noul: idea ? 0.9 : 0.1 },
              complexity: { noul: complexity ? 0.9 : 0.1 },
              wants: { choice: wants ?? 'answer', confidence: 0.9 },
              clarity: { score: 3.2 },
            },
          });
        }
      } else if (path === '/translate') {
        if (fake.fail.translate) send(fake.fail.translate, { error: {} });
        else {
          send(200, {
            translated_text: ENGLISH,
            source_language_code: 'ta-IN',
          });
        }
      } else if (path === '/doc-ai/v1/job/parse') {
        send(201, { job_id: 'fake', status: 'pending' });
      } else if (path === '/doc-ai/v1/job/fake/status') {
        send(200, { job_id: 'fake', status: 'completed' });
      } else if (path === '/doc-ai/v1/job/fake/results') {
        const text = `\`\`\`python\n${CODE}\n\`\`\``;
        send(200, {
          documents: [{ pages: [{ blocks: [{ text, reading_order: 1 }] }] }],
        });
      } else send(404, { error: { message: 'not found' } });
    });
  });

  const sockets = new WebSocketServer({ noServer: true });
  http.on('upgrade', (request, socket, head) => {
    // The other side may reset a connection that was refused.
    socket.on('error', () => undefined);
    if (
      fake.fail.realtime === 'refuse' ||
      !request.headers['api-subscription-key']
    ) {
      socket.end('HTTP/1.1 403 Forbidden\r\n\r\n');
      return;
    }
    fake.requests.push({ path: request.url ?? '', body: '' });
    sockets.handleUpgrade(request, socket, head, (client) => {
      const send = (message: object) => client.send(JSON.stringify(message));
      const words = HEARD.split(' ');
      let chunks = 0;
      let utterance = -1;
      send({ event: 'session.begin', request_id: 'fake', config: {} });
      client.on('message', (data: Buffer) => {
        const message = JSON.parse(data.toString()) as {
          event: string;
          audio?: string;
        };
        if (message.event === 'speech_start') {
          chunks = 0;
          utterance += 1;
        } else if (message.event === 'audio_input') {
          const audio = Buffer.from(message.audio ?? '', 'base64');
          if (audio.length > MAX_CHUNK_BYTES) {
            send({ event: 'error', code: 'chunk_too_large', is_fatal: false });
            return;
          }
          fake.audioBytes += audio.length;
          chunks += 1;
          if (fake.fail.realtime === 'drop' && chunks === 3) client.terminate();
          else if (chunks % 3 === 0) {
            const text = words.slice(0, chunks / 3).join(' ');
            send({
              event: 'transcript.partial',
              utterance_idx: utterance,
              text,
              language: 'ta-IN',
            });
          }
        } else if (
          message.event === 'speech_end' &&
          fake.fail.realtime !== 'silent'
        ) {
          setTimeout(() => {
            send({
              event: 'transcript.final',
              utterance_idx: utterance,
              text: HEARD,
              language: 'ta-IN',
              language_confidence: '0.97',
            });
          }, 50);
        } else if (message.event === 'ping') send({ event: 'pong' });
      });
    });
  });

  await new Promise<void>((resolve) => http.listen(port, '127.0.0.1', resolve));
  fake.url = `http://127.0.0.1:${(http.address() as AddressInfo).port}`;
  return fake;
}

/** A soft 0.6 second tone. It is WAV, which browsers play whatever the label. */
function tone(): Buffer {
  const rate = 16_000;
  const samples = rate * 0.6;
  const wav = Buffer.alloc(44 + samples * 2);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(36 + samples * 2, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(rate, 24);
  wav.writeUInt32LE(rate * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(samples * 2, 40);
  for (let i = 0; i < samples; i += 1) {
    wav.writeInt16LE(
      Math.round(Math.sin((i / rate) * 2 * Math.PI * 330) * 3000),
      44 + i * 2,
    );
  }
  return wav;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const fake = await startFakeSarvam(4010);
  console.log(`Fake Sarvam on ${fake.url}. Set SARVAM_BASE_URL to it in .env.`);
}
