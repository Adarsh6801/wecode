import { Module, type FactoryProvider } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.js';
import { BoardReader } from './board-reader.js';
import { Bulbul } from './bulbul.js';
import { ClonedVoice } from './cloned-voice.js';
import { CommandReader } from './command-reader.js';
import { SarvamChat } from './chat.js';
import type { SarvamOptions } from './http.js';
import { Prism } from './prism.js';
import { Saaras } from './saaras.js';
import { Translator } from './translate.js';
import { Vision } from './vision.js';

const optionsOf = (config: ConfigService<Env, true>): SarvamOptions => ({
  apiKey: config.get('SARVAM_API_KEY', { infer: true }),
  baseUrl: config.get('SARVAM_BASE_URL', { infer: true }),
});

function provide<T>(
  client: new (options: SarvamOptions) => T,
): FactoryProvider<T> {
  return {
    provide: client,
    inject: [ConfigService],
    useFactory: (config: ConfigService<Env, true>) =>
      new client(optionsOf(config)),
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
  providers: [
    ...CLIENTS.map((client) => provide<unknown>(client)),
    {
      provide: ClonedVoice,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) =>
        new ClonedVoice(
          optionsOf(config),
          config.get('TUTOR_VOICE_ID', { infer: true }),
        ),
    },
  ],
  exports: [...CLIENTS, ClonedVoice],
})
export class SarvamModule {}
