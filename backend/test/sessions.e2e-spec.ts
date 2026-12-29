import { randomUUID } from 'node:crypto';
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

const DATABASE = 'wecode-e2e';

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
    fake.judgement = { verdict: 'partly' };
    fake.replies = [];
    fake.boards = [];
    fake.commands = [];
    fake.requests = [];
  });

  afterAll(async () => {
    const mongo = app.get<Connection>(getConnectionToken());
    if (mongo.name === DATABASE) await mongo.dropDatabase();
    await app.close();
    await fake.close();
  });

  const api = () => request(app.getHttpServer());

  async function createSession(language = 'ta-IN', mode = 'practice') {
    const { body } = await api()
      .post('/api/sessions')
      .send({ problemSlug: 'two-sum', mode, language })
      .expect(201);
    return body as {
      sessionId: string;
      tutor: { text: string; audio: string[] };
      secondsLeft?: number;
    };
  }

  function connect(sessionId?: string, origin = 'http://localhost:3000') {
    const { port } = app.getHttpServer().address() as AddressInfo;
    return new WebSocket(
      `ws://127.0.0.1:${port}/api/${sessionId ? `sessions/${sessionId}/` : ''}listen`,
      { origin },
    );
  }

  it('translates a statement once and keeps it', async () => {
    const get = (language: string) =>
      api().get(`/api/problems/two-sum?language=${language}`).expect(200);
    const translations = () =>
      fake.requests.filter(({ path }) => path === '/translate').length;
    const [first] = await Promise.all([get('ta-IN'), get('ta-IN')]);
    expect(first.body.translation).toBe(ENGLISH);
    expect(first.body.idea).toBeUndefined();
    await get('ta-IN');
    expect(translations()).toBe(1);
    expect((await get('en-IN')).body.translation).toBeUndefined();
    fake.fail.translate = 500;
    const failed = await get('ml-IN');
    expect(failed.body.statement).toContain('target');
    expect(failed.body.translation).toBeUndefined();
  });

  it('opens the problem out loud', async () => {
    const { tutor } = await createSession();
    expect(tutor.text).toBe(REPLY);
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

  const say = async (sessionId: string, body: object) =>
    (
      await api()
        .post(`/api/sessions/${sessionId}/turns`)
        .send({ text: 'my idea', ...body })
        .expect(200)
    ).body;
  const lastPrompt = () => {
    const chat = fake.requests.findLast(
      ({ path }) => path === '/v2/chat/completions',
    )!;
    return (JSON.parse(chat.body) as { messages: { content: string }[] })
      .messages[0].content;
  };

  it('lists all 141 problems without their answers', async () => {
    const { body } = await api().get('/api/problems').expect(200);
    expect(body.problems).toHaveLength(141);
    expect(
      body.problems.filter(
        ({ notes }: { notes: string }) => notes === 'written',
      ),
    ).toHaveLength(14);
    expect(body.problems[0]).toHaveProperty('args');
    const { text } = await api().get('/api/problems/two-sum').expect(200);
    expect(text).toContain('sum equals the target');
    expect(text).not.toContain('hashmap');
    await api().get('/api/problems/nope').expect(404);
    await api()
      .post('/api/sessions')
      .send({ problemSlug: 'nope', mode: 'practice', language: 'ta-IN' })
      .expect(404);
  });

  it('draws the array the learner says, without judging it', async () => {
    const { sessionId } = await createSession();
    const turn = (text: string) =>
      api()
        .post(`/api/sessions/${sessionId}/turns`)
        .send({ text, language: 'ta-IN' })
        .expect(200);
    const action = { name: null, values: null, indexes: null };
    fake.boards = [
      {
        actions: [{ ...action, do: 'show_array', values: ['3', '2', '4'] }],
        only_commands: true,
      },
      {
        actions: [{ ...action, do: 'move_pointer', name: 'i', indexes: [1] }],
        only_commands: false,
      },
    ];
    const shown = (await turn('nums 3, 2, 4')).body;
    expect(shown.board.cells).toHaveLength(3);
    expect(shown.learner.verdict).toBeUndefined();
    expect(lastPrompt()).toContain('nums = [3, 2, 4] is on the screen');

    const moved = (await turn('i at 1, then two loops')).body;
    expect(moved.board.pointers).toEqual([{ name: 'i', index: 1 }]);
    expect(moved.learner.verdict).toBe('partly');
    // The first command wasn't a miss, so this is still the first question.
    expect(lastPrompt()).toContain('million numbers');
    expect(lastPrompt()).toContain('i at 1');
    expect((await turn('two loops')).body.board.pointers).toHaveLength(1);
  });

  describe('Trace it with me', () => {
    const run = {
      language: 'ta-IN',
      code: 'def f(nums):\n    total = 0\n    return total',
      steps: [
        { line: 2, changes: { total: '0' }, returned: null },
        { line: 3, changes: {}, returned: '0' },
      ],
      problem: null,
    };
    const trace = (id: string, body: object = run) =>
      api().post(`/api/sessions/${id}/trace`).send(body);

    it('explains and speaks each step', async () => {
      const { sessionId } = await createSession();
      fake.replies = ['{"say":["total is 0","it returns 0"]}'];
      const { steps } = (await trace(sessionId).expect(200)).body;
      expect(steps.map(({ text }: { text: string }) => text)).toEqual([
        'total is 0',
        'it returns 0',
      ]);
      expect(lastPrompt()).toContain('Tamil');
      await api().get(steps[1].audio).expect(200);
      await api().get(steps[1].audio.replace(/1$/, '2')).expect(404);
    });

    it('does without words when they do not fit the steps', async () => {
      const { sessionId } = await createSession();
      fake.replies = ['{"say":["only one"]}'];
      expect((await trace(sessionId).expect(200)).body).toEqual({ steps: [] });
    });

    it('waits until an interview is over', async () => {
      const { sessionId } = await createSession('ta-IN', 'interview');
      await trace(sessionId).expect(409);
      await api().post(`/api/sessions/${sessionId}/finish`).expect(200);
      await trace(sessionId).expect(200);
    });

    it('refuses a trace that is too long', async () => {
      const { sessionId } = await createSession();
      const steps = Array(10).fill(run.steps[0]);
      await trace(sessionId, { ...run, steps }).expect(400);
    });
  });

  it('teaches a whole lesson, from first idea to wrap-up', async () => {
    const { sessionId } = await createSession();
    const first = await say(sessionId, {});
    expect(first.learner.verdict).toBe('partly');
    expect(lastPrompt()).toContain('million numbers');
    // The tutor model isn't told the approach while the learner looks for it.
    expect(lastPrompt()).not.toContain('hashmap');

    await say(sessionId, {});
    expect(lastPrompt()).toContain('which other number you need');

    fake.judgement = { verdict: 'on_track', idea: true };
    const found = await say(sessionId, {});
    expect(found.learner.verdict).toBe('on_track');
    expect(lastPrompt()).toContain('time complexity');

    fake.judgement = { verdict: 'on_track', complexity: true };
    await say(sessionId, {});
    expect(lastPrompt()).toContain('Code button');

    fake.judgement = { verdict: 'off_track' };
    const buggy = await say(sessionId, { code: CODE });
    expect(buggy).toMatchObject({ ended: false });
    expect(lastPrompt()).toContain('without fixing it');

    fake.judgement = { verdict: 'on_track' };
    const done = await say(sessionId, { code: CODE });
    expect(done.ended).toBe(true);
    expect(lastPrompt()).toContain('wrote correct code');
    expect(lastPrompt()).toContain('without hints');

    await api()
      .post(`/api/sessions/${sessionId}/turns`)
      .send({ text: 'more' })
      .expect(409, { code: 'session_ended' });
  });

  it('scores a session and adds it to the learner’s progress', async () => {
    const learnerId = randomUUID();
    const progress = async () =>
      (await api().get(`/api/learners/${learnerId}/progress`).expect(200)).body;
    expect(await progress()).toMatchObject({ streak: 0, problems: [] });
    const start = async () =>
      (
        await api()
          .post('/api/sessions')
          .send({
            problemSlug: 'two-sum',
            mode: 'practice',
            language: 'ta-IN',
            learnerId,
          })
          .expect(201)
      ).body.sessionId as string;

    const id = await start();
    fake.judgement = { verdict: 'on_track', idea: true, complexity: true };
    expect((await say(id, {})).score).toBeUndefined();
    await api().get(`/api/sessions/${id}/notes`).expect(404);
    const done = await say(id, { code: CODE });
    const notes = () => api().get(`/api/sessions/${id}/notes`).expect(200);
    fake.fail.translate = 500;
    expect((await notes()).body.parts[0].heading).toBe('The idea');
    fake.fail = {};
    expect((await notes()).body).toEqual({
      language: 'ta-IN',
      parts: [
        {
          heading: ENGLISH,
          text: ENGLISH,
          english: expect.stringContaining('hashmap'),
        },
        { heading: ENGLISH, text: 'O(n)' },
      ],
    });
    expect(done.score).toEqual({
      overall: 4.8,
      rubric: { approach: 5, complexity: 5, communication: 4, code: 5 },
    });
    expect(await progress()).toMatchObject({
      streak: 1,
      practisedToday: true,
      solved: 1,
      problems: [{ slug: 'two-sum', solved: true, score: 4.8 }],
      today: ['two-sum'],
      last: 'two-sum',
    });

    // Without Prism's rating the rest still counts, and so does leaving early.
    const second = await start();
    await say(second, {});
    fake.fail.judge = 500;
    const { body } = await api()
      .post(`/api/sessions/${second}/finish`)
      .expect(200);
    expect(body.score.rubric).toMatchObject({
      approach: 5,
      communication: null,
    });
    await api().get('/api/learners/me/progress').expect(400);
  });

  const command = (fields: object) => ({ value: null, ...fields });

  it('reads commands for the screen the learner is on', async () => {
    const read = async (screen: string, ...commands: object[]) => {
      fake.commands = [commands.map(command)];
      return (
        await api()
          .post('/api/commands')
          .send({ text: 'anything', screen })
          .expect(200)
      ).body.commands;
    };
    expect(
      await read(
        'home',
        { do: 'open_week', value: '6' },
        { do: 'start_problem', value: 'Two Sum|Made Up' },
        { do: 'open_week', value: '40' },
        { do: 'next_step' },
      ),
    ).toEqual([
      { do: 'open_week', week: 6 },
      { do: 'start_problem', problems: ['two-sum'] },
    ]);
    expect(await read('language', { do: 'set_language' })).toEqual([]);
    await api()
      .post('/api/commands')
      .send({ text: 'x', screen: 'nowhere' })
      .expect(400);
  });

  it('hands commands in a lesson to the app, and leaves the lesson alone', async () => {
    const { sessionId } = await createSession();
    fake.commands = [[command({ do: 'show_code' })]];
    expect(await say(sessionId, { text: 'show code' })).toEqual({
      commands: [{ do: 'show_code' }],
    });
    // A long answer is never taken for a command, and neither is code.
    fake.commands = [[command({ do: 'end_session' })]];
    const text = 'I would loop over it and stop at the end of it';
    expect((await say(sessionId, { text })).tutor.index).toBe(2);
    expect((await say(sessionId, { code: CODE })).tutor.index).toBe(4);
  });

  it('stays in the language when a word or two sounds English', async () => {
    const { sessionId } = await createSession();
    const short = await say(sessionId, { text: 'Hashmap.', language: 'en-IN' });
    expect(short.tutor).toMatchObject({ language: 'ta-IN' });
    const long = await say(sessionId, {
      text: 'I would keep the numbers in a dictionary',
      language: 'en-IN',
    });
    expect(long.tutor).toMatchObject({ language: 'en-IN' });
  });

  it('switches language when asked, without counting it as an answer', async () => {
    const { sessionId } = await createSession();
    fake.commands = [[command({ do: 'set_language', value: 'ml-IN' })]];
    const { learner, tutor } = await say(sessionId, {
      text: 'speak Malayalam',
      language: 'ta-IN',
    });
    expect(learner).toMatchObject({ language: 'ta-IN' });
    expect(tutor).toMatchObject({ language: 'ml-IN' });
    expect(lastPrompt()).toContain('Reply only in Malayalam');
    expect(lastPrompt()).toContain('bring them back');
  });

  it('speaks for the app, and only from its own words', async () => {
    const { sessionId } = await createSession('ta-IN', 'interview');
    const speech = async (path: string, status = 200) => {
      await api().get(`/api/say/${path}`).expect(status);
      return status === 200
        ? (JSON.parse(
            fake.requests.findLast(({ path: to }) => to === '/text-to-speech')!
              .body,
          ) as object)
        : undefined;
    };
    expect(await speech('phrase/confirm_end?language=ta-IN')).toMatchObject({
      text: ENGLISH,
      language_code: 'ta-IN',
    });
    expect(await speech('title/two-sum?language=ta-IN')).toMatchObject({
      text: 'Two Sum.',
    });
    expect(await speech('week/6?language=xx')).toMatchObject({
      language_code: 'en-IN',
    });
    expect(await speech(`time-left/${sessionId}`)).toMatchObject({
      text: 'You have about 15 minutes left.',
    });
    expect(await speech(`progress/${randomUUID()}`)).toMatchObject({
      text: expect.stringContaining('not practised yet') as string,
    });
    await speech(`score/${sessionId}`, 404);
    await api().post(`/api/sessions/${sessionId}/finish`).expect(200);
    expect(await speech(`score/${sessionId}`)).toMatchObject({
      text: expect.stringContaining('no score') as string,
    });
    await speech('phrase/buy_this', 404);
    await speech('week/13', 404);

    // Still says it, in English, when it can't be translated.
    fake.fail.translate = 500;
    expect(await speech('phrase/which_one?language=ml-IN')).toMatchObject({
      text: expect.stringContaining('Which one') as string,
    });
  });

  it('listens for commands outside a session', async () => {
    const socket = connect();
    await new Promise((resolve) => socket.once('open', resolve));
    await vi.waitFor(() => {
      const url = fake.requests.findLast(({ path }) =>
        path.includes('realtime'),
      );
      expect(decodeURIComponent(url!.path)).toContain('mock+interview');
    });
    socket.close();
  });

  it('calls a data structure alone partly right', async () => {
    fake.judgement = { verdict: 'on_track', idea: false };
    const { sessionId } = await createSession();
    expect((await say(sessionId, {})).learner.verdict).toBe('partly');
  });

  it('never gives the approach away early', async () => {
    const { sessionId } = await createSession();
    fake.replies = ['Use a HashMap!', 'What do you repeat?'];
    expect((await say(sessionId, {})).tutor.text).toBe('What do you repeat?');
    expect(lastPrompt()).toContain('must not contain any of these words: hash');

    fake.replies = ['Use a hashmap!', 'A dictionary!'];
    expect((await say(sessionId, {})).tutor.text).toBe(ENGLISH);

    fake.replies = ['Yes, a hashmap fits.'];
    const own = await say(sessionId, { text: 'maybe a hashmap' });
    expect(own.tutor.text).toBe('Yes, a hashmap fits.');
  });

  it('gives no hints or labels in an interview, and keeps time', async () => {
    const { sessionId, secondsLeft } = await createSession(
      'ta-IN',
      'interview',
    );
    expect(secondsLeft).toBe(900);
    const turn = await say(sessionId, {});
    expect(turn.learner.verdict).toBeUndefined();
    expect(lastPrompt()).toContain('do not help');
    fake.judgement = { verdict: 'not_an_answer', wants: 'hint' };
    await say(sessionId, {});
    expect(lastPrompt()).toContain('no hints in an interview');

    await app
      .get<Connection>(getConnectionToken())
      .collection<{ _id: string }>('sessions')
      .updateOne(
        { _id: sessionId },
        { $set: { startedAt: new Date(Date.now() - 16 * 60_000) } },
      );
    expect((await say(sessionId, {})).ended).toBe(true);
  });

  it('finishes when asked, once', async () => {
    const { sessionId } = await createSession();
    const finish = () => api().post(`/api/sessions/${sessionId}/finish`);
    const { body } = await finish().expect(200);
    expect(body).toMatchObject({ ended: true, tutor: { index: 1 } });
    await finish().expect(409);
  });

  it('carries on when Prism fails', async () => {
    fake.fail.judge = 500;
    const { sessionId } = await createSession();
    const { learner, tutor } = await say(sessionId, {});
    expect(learner.verdict).toBeUndefined();
    expect(tutor.text).toBe(REPLY);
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
