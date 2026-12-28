import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { MongooseModule } from '@nestjs/mongoose';
import { UsageGuard } from './usage.guard.js';
import { USAGE_MODEL, usageSchema } from './usage.schema.js';
import { UsageService } from './usage.service.js';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: USAGE_MODEL, schema: usageSchema }]),
  ],
  providers: [UsageService, { provide: APP_GUARD, useClass: UsageGuard }],
  exports: [UsageService],
})
export class UsageModule {}
