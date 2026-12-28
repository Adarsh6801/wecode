import type { IncomingMessage } from 'node:http';
import { Injectable, Logger, type OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import type { Env } from '../config/env.js';
import { USAGE_MODEL, type Usage } from './usage.schema.js';

export type LimitCode = 'visitor_limit' | 'daily_limit';

const HOUR_MS = 3_600_000;

/**
 * Protects the Sarvam credits, since anyone with the link can use the app.
 * Addresses stay in memory and are forgotten each hour. Only the day's total is
 * saved, so that a restart doesn't start the day again.
 */
@Injectable()
export class UsageService implements OnModuleInit {
  private readonly logger = new Logger(UsageService.name);
  private readonly visitors = new Map<string, number>();
  private hour = 0;
  private day = '';
  private today = 0;

  constructor(
    @InjectModel(USAGE_MODEL) private readonly model: Model<Usage>,
    private readonly config: ConfigService<Env, true>,
  ) {}

  async onModuleInit() {
    const day = dayInIndia(Date.now());
    const saved = await this.model.findById(day).lean();
    this.day = day;
    this.today = saved?.requests ?? 0;
  }

  /** Counts a request, or says which limit it is over. */
  count(visitor: string, now = Date.now()): LimitCode | undefined {
    this.startPeriods(now);
    const used = this.visitors.get(visitor) ?? 0;
    if (used >= this.config.get('VISITOR_HOURLY_LIMIT', { infer: true })) {
      return 'visitor_limit';
    }
    if (this.today >= this.config.get('DAILY_LIMIT', { infer: true })) {
      return 'daily_limit';
    }
    this.visitors.set(visitor, used + 1);
    this.today += 1;
    // Not waited for: the count in memory is the one that decides.
    this.model
      .updateOne({ _id: this.day }, { $inc: { requests: 1 } }, { upsert: true })
      .catch((error: unknown) => this.logger.error(error));
    return undefined;
  }

  private startPeriods(now: number) {
    const hour = Math.floor(now / HOUR_MS);
    if (hour !== this.hour) {
      this.hour = hour;
      this.visitors.clear();
    }
    const day = dayInIndia(now);
    if (day !== this.day) {
      this.day = day;
      this.today = 0;
    }
  }
}

/**
 * Cloudflare, in front of Render, sets this header itself, so a visitor can't
 * pretend to be someone else. X-Forwarded-For could be made up.
 */
export function visitorOf({ headers, socket }: IncomingMessage): string {
  const address = headers['cf-connecting-ip'];
  return typeof address === 'string'
    ? address
    : (socket.remoteAddress ?? 'unknown');
}

const dayInIndia = (now: number) =>
  new Date(now).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
