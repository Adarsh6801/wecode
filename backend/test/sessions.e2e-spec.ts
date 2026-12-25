import { readFile } from 'node:fs/promises';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { INestApplication } from '@nestjs/common';
import { getConnectionToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import type { Connection } from 'mongoose';
import request from 'supertest';
import { WebSocket } from 'ws';
import type { ListenMessage } from '../src/sessions/listen.gateway.js';
import {
  CODE,
  ENGLISH,
  HEARD,
  REPLY,
  startFakeSarvam,
  type FakeSarvam,
} from './fake-sarvam.js';

const DATABASE = 'pesu-code-e2e';

describe('voice sessions (e2e)', () => {
  let app: INestApplication<Server>;
  let fake: FakeSarvam;

  beforeAll(async () => {
    fake = await startFakeSarvam();
    Object.assign(process.env, {
      SARVAM_API_KEY: 'test-key',
      SARVAM_BASE_URL: fake.url,
      MONGODB_URI: `mongodb://127.0.0.1:27017/${DATABASE}`,
      CORS_ORIGINS: 'http://localhost:3000',
    });
    const { AppModule } = await import('../src/app.module.js');
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication();
    app.setGlobalPrefix('api');
    await app.listen(0, '127.0.0.1');
  });

  beforeEach(() => {
    fake.fail = {};
    fake.verdict = { choice: 'partly', confidence: 0.7 };
    fake.requests = [];
  });

  afterAll(async () => {
    const mongo = app.get<Connection>(getConnectionToken());
    if (mongo.name === DATABASE) await mongo.dropDatabase();
    await app.close();
    await fake.close();
  });

  const api = () => request(app.getHttpServer());

  async function createSession(language = 'ta-IN') {
    const { body } = await api()
      .post('/api/sessions')
      .send({ language })
      .expect(201);
    return body as {
      sessionId: string;
      tutor: { text: string; audio: string[] };
    };
  }

  function connect(sessionId: string, origin = 'http://localhost:3000') {
    const { port } = app.getHttpServer().address() as AddressInfo;
    return new WebSocket(
      `ws://127.0.0.1:${port}/api/sessions/${sessionId}/listen`,
      { origin },
    );
  }

  it('greets the learner in their language, with audio', async () => {
    const { tutor } = await createSession();
    expect(tutor.text).toContain('வணக்கம்');
    const audio = await api().get(tutor.audio[0]).expect(200);
    expect(audio.headers['content-type']).toBe('audio/mpeg');
    const speech = JSON.parse(fake.requests.at(-1)!.body) as object;
    expect(speech).toMatchObject({
      model: 'bulbul:v4-flash',
      language_code: 'ta-IN',
      speaker: 'nila_ta_customer',
    });
  });

  it('turns speech into captions and a spoken reply', async () => {
    const { sessionId } = await createSession('en-IN');
    const socket = connect(sessionId);
    const messages: ListenMessage[] = [];
    await new Promise((resolve) => socket.once('open', resolve));
    const final = new Promise<void>((resolve) =>
      socket.on('message', (data: Buffer) => {
        const message = JSON.parse(data.toString()) as ListenMessage;
        messages.push(message);
        if (message.type === 'final') resolve();
      }),
    );
    socket.send(JSON.stringify({ type: 'start' }));
    for (let i = 0; i < 9; i += 1) {
      socket.send(Buffer.alloc(3200));
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
    socket.send(JSON.stringify({ type: 'stop' }));
    await final;
    socket.close();
    expect(messages[0].type).toBe('partial');
    expect(messages.at(-1)).toEqual({
      type: 'final',
      text: HEARD,
      language: 'ta-IN',
    });

    const { body } = await api()
      .post(`/api/sessions/${sessionId}/turns`)
      .send({ text: HEARD, language: 'ta-IN' })
      .expect(200);
    expect(body).toMatchObject({
      learner: { text: HEARD, language: 'ta-IN' },
      tutor: { text: REPLY, language: 'ta-IN' },
    });
    await api().get(body.tutor.audio[0]).expect(200);
  });

  it('keeps the last language when the detected one has no voice', async () => {
    const { sessionId } = await createSession('ml-IN');
    const { body } = await api()
      .post(`/api/sessions/${sessionId}/turns`)
      .send({ text: 'hello', language: 'ur-IN' })
      .expect(200);
    expect(body.tutor.language).toBe('ml-IN');
  });

  it('saves nothing when the tutor fails, so the turn can be retried', async () => {
    const { sessionId } = await createSession();
    const send = () =>
      api().post(`/api/sessions/${sessionId}/turns`).send({ text: 'hello' });
    fake.fail.chat = 402;
    await send().expect(503, { code: 'out_of_credits' });
    fake.fail.chat = 503;
    await send().expect(502, { code: 'sarvam_failed' });
    fake.fail = {};
    const { body } = await send().expect(200);
    expect(body.tutor.audio[0]).toContain('/turns/2/');
  });

  it('judges answers and helps more once the learner is stuck', async () => {
    const { sessionId } = await createSession();
    const say = (text: string) =>
      api().post(`/api/sessions/${sessionId}/turns`).send({ text }).expect(200);
    const systemPrompt = () => {
      const chat = fake.requests.findLast(
        ({ path }) => path === '/v2/chat/completions',
      )!;
      return (JSON.parse(chat.body) as { messages: { content: string }[] })
        .messages[0].content;
    };
    for (const text of ['first try', 'second try']) {
      const { body } = await say(text);
      expect(systemPrompt()).not.toContain('missed twice');
      await api()
        .get(`/api/sessions/${sessionId}/turns/${body.learner.index}/verdict`)
        .expect(200, { verdict: 'partly' });
    }
    await say('third try');
    expect(systemPrompt()).toContain('missed twice');
  });

  it('gives no verdict when Prism is unsure', async () => {
    fake.verdict = { choice: 'off_track', confidence: 0.4 };
    const { sessionId } = await createSession();
    await api()
      .post(`/api/sessions/${sessionId}/turns`)
      .send({ text: 'hmm' })
      .expect(200);
    await api()
      .get(`/api/sessions/${sessionId}/turns/1/verdict`)
      .expect(200, { verdict: null });
    await api().get(`/api/sessions/${sessionId}/turns/0/verdict`).expect(404);
  });

  it('translates a turn once and keeps it', async () => {
    const { sessionId } = await createSession();
    const english = () =>
      api()
        .get(`/api/sessions/${sessionId}/turns/0/english`)
        .expect(200, { english: ENGLISH });
    await english();
    await english();
    expect(
      fake.requests.filter(({ path }) => path === '/translate'),
    ).toHaveLength(1);
  });

  it('gives the tutor earlier turns in English after a switch', async () => {
    const { sessionId } = await createSession('ta-IN');
    const say = (text: string, language: string) =>
      api()
        .post(`/api/sessions/${sessionId}/turns`)
        .send({ text, language })
        .expect(200);
    await say('முதல்', 'ta-IN');
    await say('രണ്ട്', 'ml-IN');
    const chat = fake.requests.findLast(
      ({ path }) => path === '/v2/chat/completions',
    )!;
    expect(chat.body).toContain(ENGLISH);
    expect(chat.body).toContain('രണ്ട്');
    expect(chat.body).not.toContain('முதல்');
  });

  it('reads code from a photo and sends it to the tutor', async () => {
    const { sessionId } = await createSession();
    const photo = await readFile('test/fixtures/handwritten-code.jpg');
    const upload = (file: Buffer) =>
      api()
        .post(`/api/sessions/${sessionId}/photo`)
        .attach('photo', file, 'code.jpg');
    await upload(photo).expect(200, { code: CODE });
    await upload(Buffer.from('not a photo')).expect(400);
    await upload(Buffer.alloc(6 * 1024 * 1024)).expect(413);

    const { body } = await api()
      .post(`/api/sessions/${sessionId}/turns`)
      .send({ text: 'Check my code', code: CODE })
      .expect(200);
    expect(body.learner.code).toBe(CODE);
    expect(fake.requests.at(-1)!.body).toContain('def two_sum');
  });

  it('refuses bad input', async () => {
    const { sessionId } = await createSession();
    const unknown = '00000000-0000-4000-8000-000000000000';
    await Promise.all([
      api().post('/api/sessions').send({ language: 'fr-FR' }).expect(400),
      api()
        .post(`/api/sessions/${sessionId}/turns`)
        .send({ text: '  ' })
        .expect(400),
      api()
        .post(`/api/sessions/${unknown}/turns`)
        .send({ text: 'hi' })
        .expect(404),
      api().get(`/api/sessions/${sessionId}/turns/0/audio/9`).expect(404),
    ]);
  });

  it.each([
    [
      'an unknown session',
      '00000000-0000-4000-8000-000000000000',
      undefined,
      404,
    ],
    ['another site', undefined, 'https://evil.example', 403],
  ])('refuses to listen for %s', async (_, id, origin, status) => {
    const socket = connect(id ?? (await createSession()).sessionId, origin);
    const code = await new Promise((resolve) => {
      socket.on('unexpected-response', (_request, response) => {
        resolve(response.statusCode);
        response.destroy();
      });
      socket.on('open', () => resolve('open'));
    });
    expect(code).toBe(status);
  });
});
