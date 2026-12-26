import { Controller, Get, NotFoundException, Param } from '@nestjs/common';
import { findProblem, PROBLEMS } from './problems.js';

@Controller('problems')
export class ProblemsController {
  @Get()
  list() {
    return { problems: PROBLEMS };
  }

  /** Leaves out the notes, which hold the answer. */
  @Get(':slug')
  get(@Param('slug') slug: string) {
    const listed = PROBLEMS.find((problem) => problem.slug === slug);
    if (!listed) throw new NotFoundException();
    const notes = findProblem(slug)?.notes;
    return {
      ...listed,
      statement: notes?.statement,
      example: notes?.example,
    };
  }
}
