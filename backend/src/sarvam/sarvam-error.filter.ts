import {
  Catch,
  HttpStatus,
  Logger,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common';
import type { Response } from 'express';
import { SarvamError } from './http.js';

/** Answers with a code the app can act on, and keeps the details in the log. */
@Catch(SarvamError)
export class SarvamErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger('Sarvam');

  catch(error: SarvamError, host: ArgumentsHost) {
    this.logger.error(error.message);
    const response = host.switchToHttp().getResponse<Response>();
    if (error.status === 402) {
      response
        .status(HttpStatus.SERVICE_UNAVAILABLE)
        .json({ code: 'out_of_credits' });
    } else {
      response.status(HttpStatus.BAD_GATEWAY).json({ code: 'sarvam_failed' });
    }
  }
}
