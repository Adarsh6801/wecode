import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SarvamModule } from '../sarvam/sarvam.module.js';
import { SpeechService } from '../speech/speech.service.js';
import { UsageModule } from '../usage/usage.module.js';
import { LearnersController } from './learners.controller.js';
import { ListenGateway } from './listen.gateway.js';
import { SESSION_MODEL, sessionSchema } from './session.schema.js';
import { SessionsController } from './sessions.controller.js';
import { SessionsService } from './sessions.service.js';

@Module({
  imports: [
    SarvamModule,
    UsageModule,
    MongooseModule.forFeature([{ name: SESSION_MODEL, schema: sessionSchema }]),
  ],
  controllers: [SessionsController, LearnersController],
  providers: [SessionsService, SpeechService, ListenGateway],
  exports: [SessionsService, SpeechService],
})
export class SessionsModule {}
