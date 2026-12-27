import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  NotFoundException,
  Param,
  ParseIntPipe,
  ParseUUIDPipe,
  Post,
  Query,
  StandardSchemaValidationPipe,
  StreamableFile,
  UseFilters,
  UsePipes,
} from '@nestjs/common';
import { z } from 'zod';
import { toSpokenLanguage } from '../languages/languages.js';
import { CommandReader, SCREEN_NAMES } from '../sarvam/command-reader.js';
import { SarvamErrorFilter } from '../sarvam/sarvam-error.filter.js';
import { PHRASE_NAMES } from './phrases.js';
import { PhrasesService } from './phrases.service.js';

const readCommands = z.object({
  text: z.string().trim().min(1).max(300),
  screen: z.enum(SCREEN_NAMES),
});

const mp3 = (audio: Buffer) =>
  new StreamableFile(audio, { type: 'audio/mpeg' });

/** What the learner's own numbers say changes, so it isn't cached. */
const CHANGES = 'private, no-store';
const STAYS = 'public, max-age=86400';

@Controller()
@UseFilters(SarvamErrorFilter)
@UsePipes(StandardSchemaValidationPipe)
export class CommandsController {
  constructor(
    private readonly reader: CommandReader,
    private readonly phrases: PhrasesService,
  ) {}

  /** For words the browser doesn't know by itself. */
  @Post('commands')
  @HttpCode(200)
  async read(
    @Body({ schema: readCommands }) body: z.infer<typeof readCommands>,
  ) {
    return { commands: await this.reader.read(body.text, body.screen) };
  }

  @Get('say/phrase/:name')
  @Header('Cache-Control', STAYS)
  async phrase(@Param('name') name: string, @Query('language') code?: string) {
    const known = PHRASE_NAMES.find((each) => each === name);
    if (!known) throw new NotFoundException();
    return mp3(await this.phrases.phrase(known, spoken(code)));
  }

  @Get('say/language/:code')
  @Header('Cache-Control', STAYS)
  async language(@Param('code') code: string) {
    return mp3(await this.phrases.language(spoken(code)));
  }

  @Get('say/title/:slug')
  @Header('Cache-Control', STAYS)
  async title(@Param('slug') slug: string, @Query('language') code?: string) {
    return mp3(await this.phrases.title(slug, spoken(code)));
  }

  @Get('say/statement/:slug')
  @Header('Cache-Control', STAYS)
  async statement(
    @Param('slug') slug: string,
    @Query('language') code?: string,
  ) {
    return mp3(await this.phrases.statement(slug, spoken(code)));
  }

  @Get('say/week/:week')
  @Header('Cache-Control', STAYS)
  async week(
    @Param('week', ParseIntPipe) week: number,
    @Query('language') code?: string,
  ) {
    return mp3(await this.phrases.week(week, spoken(code)));
  }

  @Get('say/progress/:learner')
  @Header('Cache-Control', CHANGES)
  async progress(
    @Param('learner', ParseUUIDPipe) learner: string,
    @Query('language') code?: string,
    @Query('timeZone') timeZone?: string,
  ) {
    return mp3(await this.phrases.progress(learner, timeZone, spoken(code)));
  }

  @Get('say/score/:session')
  @Header('Cache-Control', CHANGES)
  async score(
    @Param('session', ParseUUIDPipe) session: string,
    @Query('language') code?: string,
  ) {
    return mp3(await this.phrases.score(session, spoken(code)));
  }

  @Get('say/time-left/:session')
  @Header('Cache-Control', CHANGES)
  async timeLeft(
    @Param('session', ParseUUIDPipe) session: string,
    @Query('language') code?: string,
  ) {
    return mp3(await this.phrases.timeLeft(session, spoken(code)));
  }
}

const spoken = (code?: string) => toSpokenLanguage(code) ?? 'en-IN';
