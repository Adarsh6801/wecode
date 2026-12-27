import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SarvamModule } from '../sarvam/sarvam.module.js';
import { ProblemsController } from './problems.controller.js';
import { ProblemsService } from './problems.service.js';
import { TRANSLATION_MODEL, translationSchema } from './translation.schema.js';

@Module({
  imports: [
    SarvamModule,
    MongooseModule.forFeature([
      { name: TRANSLATION_MODEL, schema: translationSchema },
    ]),
  ],
  controllers: [ProblemsController],
  providers: [ProblemsService],
  exports: [ProblemsService],
})
export class ProblemsModule {}
