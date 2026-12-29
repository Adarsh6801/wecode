import {
  BadRequestException,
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
  UploadedFile,
  UseFilters,
  UseInterceptors,
  UsePipes,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { z } from 'zod';
import { LANGUAGE_CODES } from '../languages/languages.js';
import { MODES } from '../problems/problems.js';
import { SarvamErrorFilter } from '../sarvam/sarvam-error.filter.js';
import { SessionsService } from './sessions.service.js';
import { traceRequest, type TraceRequest } from './trace.js';

const createSession = z.object({
  problemSlug: z.string().max(100),
  mode: z.enum(MODES),
  language: z.enum(LANGUAGE_CODES),
  learnerId: z.uuid().optional(),
});

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

const addTurn = z.object({
  text: z.string().trim().min(1).max(2000),
  /** As detected by Saaras; unknown codes keep the session's language. */
  language: z.string().max(10).optional(),
  code: z.string().trim().min(1).max(4000).optional(),
});

@Controller('sessions')
@UseFilters(SarvamErrorFilter)
@UsePipes(StandardSchemaValidationPipe)
export class SessionsController {
  constructor(private readonly sessions: SessionsService) {}

  @Post()
  create(@Body({ schema: createSession }) body: z.infer<typeof createSession>) {
    return this.sessions.create(body);
  }

  @Post(':id/turns')
  @HttpCode(200)
  addTurn(
    @Param('id', ParseUUIDPipe) id: string,
    @Body({ schema: addTurn }) body: z.infer<typeof addTurn>,
  ) {
    return this.sessions.addTurn(id, body);
  }

  @Get(':id/turns/:turn/english')
  async english(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('turn', ParseIntPipe) turn: number,
  ) {
    return { english: await this.sessions.english(id, turn) };
  }

  @Post(':id/finish')
  @HttpCode(200)
  finish(@Param('id', ParseUUIDPipe) id: string) {
    return this.sessions.finish(id);
  }

  @Get(':id/notes')
  notes(@Param('id', ParseUUIDPipe) id: string) {
    return this.sessions.lessonNotes(id);
  }

  @Post(':id/trace')
  @HttpCode(200)
  trace(
    @Param('id', ParseUUIDPipe) id: string,
    @Body({ schema: traceRequest }) body: TraceRequest,
  ) {
    return this.sessions.trace(id, body);
  }

  @Get(':id/traces/:trace/audio/:step')
  @Header('Cache-Control', 'private, max-age=3600')
  async traceAudio(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('trace', ParseUUIDPipe) trace: string,
    @Param('step', ParseIntPipe) step: number,
  ) {
    const audio = await this.sessions.traceAudio(id, trace, step);
    return new StreamableFile(audio, { type: 'audio/mpeg' });
  }

  @Post(':id/photo')
  @HttpCode(200)
  @UseInterceptors(
    FileInterceptor('photo', { limits: { fileSize: MAX_PHOTO_BYTES } }),
  )
  async photo(
    @Param('id', ParseUUIDPipe) id: string,
    @UploadedFile() photo?: { buffer: Buffer },
  ) {
    const type = photo && imageType(photo.buffer);
    if (!type) throw new BadRequestException('Send a JPEG or PNG photo');
    return { code: await this.sessions.readPhoto(id, photo.buffer, type) };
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

/** Looks at the bytes, since a browser's file type is only a claim. */
function imageType(photo: Buffer): 'image/jpeg' | 'image/png' | undefined {
  if (photo.toString('hex', 0, 3) === 'ffd8ff') return 'image/jpeg';
  if (photo.toString('hex', 0, 4) === '89504e47') return 'image/png';
  return undefined;
}
