import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  Param,
  ParseIntPipe,
  ParseUUIDPipe,
  Post,
  StandardSchemaValidationPipe,
  StreamableFile,
  UseFilters,
  UsePipes,
} from '@nestjs/common';
import { z } from 'zod';
import { LANGUAGE_CODES } from '../languages/languages.js';
import { SarvamErrorFilter } from '../sarvam/sarvam-error.filter.js';
import { SessionsService } from './sessions.service.js';

const createSession = z.object({ language: z.enum(LANGUAGE_CODES) });

const addTurn = z.object({
  text: z.string().trim().min(1).max(2000),
  /** As detected by Saaras; unknown codes keep the session's language. */
  language: z.string().max(10).optional(),
});

@Controller('sessions')
@UseFilters(SarvamErrorFilter)
@UsePipes(StandardSchemaValidationPipe)
export class SessionsController {
  constructor(private readonly sessions: SessionsService) {}

  @Post()
  create(@Body({ schema: createSession }) body: z.infer<typeof createSession>) {
    return this.sessions.create(body.language);
  }

  @Post(':id/turns')
  @HttpCode(200)
  addTurn(
    @Param('id', ParseUUIDPipe) id: string,
    @Body({ schema: addTurn }) body: z.infer<typeof addTurn>,
  ) {
    return this.sessions.addTurn(id, body.text, body.language);
  }

  @Get(':id/turns/:turn/audio/:part')
  @Header('Cache-Control', 'private, max-age=3600')
  async audio(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('turn', ParseIntPipe) turn: number,
    @Param('part', ParseIntPipe) part: number,
  ) {
    const audio = await this.sessions.audio(id, turn, part);
    return new StreamableFile(audio, { type: 'audio/mpeg' });
  }
}
