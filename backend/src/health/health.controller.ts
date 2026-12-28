import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { ConnectionStates, type Connection } from 'mongoose';
import { Free } from '../usage/usage.guard.js';

@Free()
@Controller('health')
export class HealthController {
  constructor(@InjectConnection() private readonly mongo: Connection) {}

  @Get()
  check() {
    if (this.mongo.readyState !== ConnectionStates.connected) {
      throw new ServiceUnavailableException({ status: 'error', mongo: 'down' });
    }
    // Render sets this, so a deploy can be checked from outside.
    const version = process.env.RENDER_GIT_COMMIT?.slice(0, 7);
    return { status: 'ok', mongo: 'up', version };
  }
}
