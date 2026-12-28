import {
  Controller,
  Get,
  NotFoundException,
  Param,
  Query,
} from '@nestjs/common';
import { toSpokenLanguage } from '../languages/languages.js';
import { Free } from '../usage/usage.guard.js';
import { findProblem, PROBLEMS } from './problems.js';
import { ProblemsService } from './problems.service.js';

@Controller('problems')
export class ProblemsController {
  constructor(private readonly problems: ProblemsService) {}

  @Get()
  @Free()
  list() {
    return { problems: PROBLEMS };
  }

  /** Leaves out the rest of the notes, which hold the answer. */
  @Get(':slug')
  async get(@Param('slug') slug: string, @Query('language') code?: string) {
    const listed = PROBLEMS.find((problem) => problem.slug === slug);
    if (!listed) throw new NotFoundException();
    const notes = findProblem(slug)?.notes;
    const language = toSpokenLanguage(code);
    return {
      ...listed,
      statement: notes?.statement,
      example: notes?.example,
      /** Missing in English, or when translating failed. */
      translation: language && (await this.problems.translate(slug, language)),
    };
  }
}
