import { Module, type FactoryProvider } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.js';
import { BoardReader } from './board-reader.js';
import { Bulbul } from './bulbul.js';
import { CommandReader } from './command-reader.js';
import { SarvamChat } from './chat.js';
import type { SarvamOptions } from './http.js';
import { Prism } from './prism.js';
import { Saaras } from './saaras.js';
import { Translator } from './translate.js';
import { Vision } from './vision.js';

function provide<T>(
  client: new (options: SarvamOptions) => T,
): FactoryProvider<T> {
  return {
    provide: client,
    inject: [ConfigService],
    useFactory: (config: ConfigService<Env, true>) =>
      new client({
        apiKey: config.get('SARVAM_API_KEY', { infer: true }),
        baseUrl: config.get('SARVAM_BASE_URL', { infer: true }),
      }),
  };
}

const CLIENTS = [
  Saaras,
  Bulbul,
  SarvamChat,
  Prism,
  Translator,
  Vision,
  BoardReader,
  CommandReader,
];

@Module({
  providers: CLIENTS.map((client) => provide<unknown>(client)),
  exports: CLIENTS,
})
export class SarvamModule {}
