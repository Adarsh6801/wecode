import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { mayStartBoard } from './board-reader.js';
import { callSarvam } from './http.js';

describe('callSarvam', () => {
  let server: Server;
  let calls: number[];
  /** Answers in turn, then 200. */
  let answers: number[];
  beforeEach(async () => {
    calls = [];
    answers = [];
    server = createServer((_, response) => {
      calls.push(performance.now());
      const status = answers.shift() ?? 200;
      response.writeHead(status, status === 429 ? { 'retry-after': '1' } : {});
      response.end('{"ok":true}');
    });
    await new Promise<void>((resolve) => server.listen(0, resolve));
  });
  afterEach(() => server.close());

  const call = (optional?: boolean) =>
    callSarvam(
      {
        apiKey: 'fake',
        baseUrl: `http://localhost:${(server.address() as AddressInfo).port}`,
      },
      '/x',
      { timeoutMs: 1000, optional },
    );

  it('waits as long as Sarvam asks when the limit is reached', async () => {
    answers = [429];
    await expect(call()).resolves.toEqual({ ok: true });
    expect(calls[1] - calls[0]).toBeGreaterThan(950);
  });

  it('gives up at once at the limit when the call is optional', async () => {
    answers = [429];
    await expect(call(true)).rejects.toMatchObject({ status: 429 });
    expect(calls).toHaveLength(1);
  });

  it('retries another failure once, and a mistake never', async () => {
    answers = [500, 500];
    await expect(call()).rejects.toMatchObject({ status: 500 });
    expect(calls).toHaveLength(2);
    answers = [400];
    await expect(call()).rejects.toMatchObject({ status: 400 });
    expect(calls).toHaveLength(3);
  });
});

describe('mayStartBoard', () => {
  it.each([
    'nums 3, 2, 4',
    'என் array மூணு ரெண்டு நாலு',
    '3 2 4 എന്ന list',
    'move i to index 2',
    'तीन, दो, चार',
  ])('reads "%s"', (text) => expect(mayStartBoard(text)).toBe(true));

  it.each([
    'ரெண்டு loop போட்டு every pair-ஐயும் check பண்ணுவேன்',
    'O(n)',
    'I would keep the numbers in a hashmap',
  ])('leaves "%s" alone', (text) => expect(mayStartBoard(text)).toBe(false));
});
