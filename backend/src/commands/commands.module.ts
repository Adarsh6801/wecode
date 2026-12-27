import { Module } from '@nestjs/common';
import { ProblemsModule } from '../problems/problems.module.js';
import { SarvamModule } from '../sarvam/sarvam.module.js';
import { SessionsModule } from '../sessions/sessions.module.js';
import { CommandsController } from './commands.controller.js';
import { PhrasesService } from './phrases.service.js';

@Module({
  imports: [SarvamModule, ProblemsModule, SessionsModule],
  controllers: [CommandsController],
  providers: [PhrasesService],
})
export class CommandsModule {}
