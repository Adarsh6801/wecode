import type { ConfigService } from '@nestjs/config';
import type { Model } from 'mongoose';
import type { Env } from '../config/env.js';
import type { Usage } from './usage.schema.js';
import { UsageService, visitorOf } from './usage.service.js';

const NOON = Date.parse('2026-12-28T12:00:00+05:30');
const HOUR = 3_600_000;

function create(limits: { visitor: number; day: number }) {
  const updateOne = vi.fn(() => Promise.resolve());
  const config = {
    get: (name: string) =>
      name === 'DAILY_LIMIT' ? limits.day : limits.visitor,
  };
  const usage = new UsageService(
    { updateOne } as unknown as Model<Usage>,
    config as unknown as ConfigService<Env, true>,
  );
  return { usage, updateOne };
}

describe('UsageService', () => {
  it('limits one visitor for the hour, and nobody else', () => {
    const { usage } = create({ visitor: 2, day: 100 });
    expect(usage.count('a', NOON)).toBeUndefined();
    expect(usage.count('a', NOON)).toBeUndefined();
    expect(usage.count('a', NOON)).toBe('visitor_limit');
    expect(usage.count('b', NOON)).toBeUndefined();
    expect(usage.count('a', NOON + HOUR)).toBeUndefined();
  });

  it('limits everyone for the day, which starts at midnight in India', () => {
    const { usage, updateOne } = create({ visitor: 100, day: 2 });
    const lateNight = Date.parse('2026-12-28T23:59:00+05:30');
    usage.count('a', NOON);
    usage.count('b', NOON);
    expect(usage.count('c', lateNight)).toBe('daily_limit');
    expect(updateOne).toHaveBeenCalledTimes(2);
    expect(usage.count('c', lateNight + 2 * 60_000)).toBeUndefined();
    expect(updateOne).toHaveBeenLastCalledWith(
      { _id: '2026-12-29' },
      { $inc: { requests: 1 } },
      { upsert: true },
    );
  });

  it('knows visitors by the address Cloudflare gives', () => {
    const request = (headers: object) =>
      ({ headers, socket: { remoteAddress: '10.0.0.1' } }) as Parameters<
        typeof visitorOf
      >[0];
    expect(visitorOf(request({ 'cf-connecting-ip': '1.2.3.4' }))).toBe(
      '1.2.3.4',
    );
    expect(visitorOf(request({ 'x-forwarded-for': '9.9.9.9' }))).toBe(
      '10.0.0.1',
    );
  });
});
