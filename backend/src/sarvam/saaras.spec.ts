import {
  HEARD,
  startFakeSarvam,
  type FakeSarvam,
} from '../../test/fake-sarvam.js';
import { MAX_UTTERANCE_BYTES, Saaras, type Transcript } from './saaras.js';

const CHUNK = Buffer.alloc(3200);

describe('SaarasListener', () => {
  let fake: FakeSarvam;
  let saaras: Saaras;
  let partials: Transcript[];

  beforeEach(async () => {
    fake = await startFakeSarvam();
    saaras = new Saaras({ apiKey: 'test-key', baseUrl: fake.url });
    partials = [];
  });
  afterEach(() => fake.close());

  const listen = () => saaras.listen((partial) => partials.push(partial));
  const restCalls = () =>
    fake.requests.filter(({ path }) => path === '/speech-to-text').length;

  async function say(listener: ReturnType<typeof listen>, chunks = 9) {
    listener.start();
    for (let i = 0; i < chunks; i += 1) {
      listener.push(CHUNK);
      await new Promise((resolve) => setTimeout(resolve, 15));
    }
    return listener.stop();
  }

  it('streams partials, then returns the final text and language', async () => {
    const listener = listen();
    expect(await say(listener)).toEqual({ text: HEARD, language: 'ta-IN' });
    expect(partials.length).toBeGreaterThan(0);
    expect(fake.audioBytes).toBe(9 * CHUNK.length);
    expect(restCalls()).toBe(0);
    listener.close();
  });

  it('splits a long burst, so the first words are not dropped', async () => {
    const listener = listen();
    listener.start();
    listener.push(Buffer.alloc(40_000));
    await listener.stop();
    expect(fake.audioBytes).toBe(40_000);
    listener.close();
  });

  it('expects a language when told one, in the code realtime uses', async () => {
    const listener = saaras.listen(() => undefined, { language: 'od-IN' });
    await say(listener);
    const { searchParams } = new URL(fake.requests[0].path, fake.url);
    expect(searchParams.get('language_code')).toBe('or-IN');
    listener.close();
  });

  it('asks for automatic language detection and manual turns', async () => {
    const listener = listen();
    await say(listener);
    const { searchParams } = new URL(fake.requests[0].path, fake.url);
    expect(Object.fromEntries(searchParams)).toMatchObject({
      model: 'saaras:v4',
      language_code: 'auto',
      mode: 'codemix',
      endpointing: 'manual',
    });
    listener.close();
  });

  it('handles several utterances on one connection', async () => {
    const listener = listen();
    await say(listener);
    await say(listener);
    expect(fake.requests).toHaveLength(1);
    listener.close();
  });

  it.each(['refuse', 'silent', 'drop'] as const)(
    'falls back to REST when realtime fails (%s)',
    async (failure) => {
      fake.fail.realtime = failure;
      const listener = listen();
      expect((await say(listener)).text).toBe(HEARD);
      expect(restCalls()).toBe(1);
      listener.close();
    },
  );

  it('reconnects for the next utterance after a failure', async () => {
    fake.fail.realtime = 'drop';
    const listener = listen();
    await say(listener);
    fake.fail.realtime = undefined;
    await say(listener);
    expect(restCalls()).toBe(1);
    listener.close();
  });

  it('refuses audio past the longest clip the fallback accepts', () => {
    const listener = listen();
    listener.start();
    expect(listener.push(Buffer.alloc(MAX_UTTERANCE_BYTES))).toBe(true);
    expect(listener.push(CHUNK)).toBe(false);
    listener.close();
  });
});
