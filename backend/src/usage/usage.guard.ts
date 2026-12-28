import {
  HttpException,
  HttpStatus,
  Injectable,
  SetMetadata,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { UsageService, visitorOf } from './usage.service.js';

const FREE = 'free';

/** For routes that never call Sarvam, so they work even over the limit. */
export const Free = () => SetMetadata(FREE, true);

@Injectable()
export class UsageGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly usage: UsageService,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const free = this.reflector.getAllAndOverride<boolean | undefined>(FREE, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (free) return true;
    const code = this.usage.count(
      visitorOf(context.switchToHttp().getRequest<Request>()),
    );
    if (code) throw new HttpException({ code }, HttpStatus.TOO_MANY_REQUESTS);
    return true;
  }
}
