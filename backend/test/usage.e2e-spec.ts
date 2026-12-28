import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { INestApplication } from '@nestjs/common';
import { getConnectionToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import type { Connection } from 'mongoose';
import request from 'supertest';
import { WebSocket } from 'ws';
import { startFakeSarvam, type FakeSarvam } from './fake-sarvam.js';

const DATABASE = 'wecode-e2e-usage';

describe('usage limits (e2e)', () => {
  let fake: FakeSarvam;
  let app: INestApplication<Server>;

  async function start() {
    const { AppModule } = await import('../src/app.module.js');
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication();
    app.setGlobalPrefix('api');
    await app.listen(0, '127.0.0.1');
  }

  beforeAll(async () => {
    fake = await startFakeSarvam();
    Object.assign(process.env, {
      SARVAM_API_KEY: 'test-key',
      SARVAM_BASE_URL: fake.url,
      MONGODB_URI: `mongodb://127.0.0.1:27017/${DATABASE}`,
      VISITOR_HOURLY_LIMIT: '2',
      DAILY_LIMIT: '3',
    });
    await start();
  });

  afterAll(async () => {
    const mongo = app.get<Connection>(getConnectionToken());
    if (mongo.name === DATABASE) await mongo.dropDatabase();
    await app.close();
    await fake.close();
  });

  const command = (visitor: string) =>
    request(app.getHttpServer())
      .post('/api/commands')
      .set('cf-connecting-ip', visitor)
      .send({ text: 'help', screen: 'home' });

  it('stops a visitor, then everyone, even after a restart', async () => {
    await command('1.1.1.1').expect(200);
    await command('1.1.1.1').expect(200);
    await command('1.1.1.1').expect(429, { code: 'visitor_limit' });

    // Speech counts too, and says why it isn't listened to.
    const { port } = app.getHttpServer().address() as AddressInfo;
    const socket = new WebSocket(`ws://127.0.0.1:${port}/api/listen`, {
      headers: { 'cf-connecting-ip': '1.1.1.1' },
    });
    const answer = new Promise((resolve) =>
      socket.once('message', (data: Buffer) =>
        resolve(JSON.parse(data.toString())),
      ),
    );
    await new Promise((resolve) => socket.once('open', resolve));
    socket.send(JSON.stringify({ type: 'start' }));
    expect(await answer).toEqual({ type: 'error', code: 'visitor_limit' });
    socket.close();

    await command('2.2.2.2').expect(200);
    await command('3.3.3.3').expect(429, { code: 'daily_limit' });

    await vi.waitFor(async () => {
      const mongo = app.get<Connection>(getConnectionToken());
      const [day] = await mongo.collection('usages').find().toArray();
      expect(day.requests).toBe(3);
    });
    await app.close();
    await start();
    await command('4.4.4.4').expect(429, { code: 'daily_limit' });
  });

  it('keeps what costs nothing open', async () => {
    const api = request(app.getHttpServer());
    await api.get('/api/health').expect(200);
    await api.get('/api/problems').expect(200);
    await api
      .get('/api/learners/7c9e6679-7425-40de-944b-e07fc1f90ae7/progress')
      .expect(200);
  });
});
