import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { Free } from '../usage/usage.guard.js';
import { SessionsService } from './sessions.service.js';

/** A learner is a random UUID kept in their browser; there is no sign-in. */
@Controller('learners')
@Free()
export class LearnersController {
  constructor(private readonly sessions: SessionsService) {}

  @Get(':id/progress')
  progress(
    @Param('id', ParseUUIDPipe) id: string,
    @Query('timeZone') timeZone?: string,
  ) {
    return this.sessions.progress(id, timeZone);
  }
}
