/**
 * Checks the key and every Sarvam product against the real API: speaks a mixed
 * Tamil and English sentence, listens to it live, judges it, asks the tutor to
 * reply, then translates and reads a code photo. Costs very little credit. Run it with `npm run check:sarvam`.
 */
import { readFile } from 'node:fs/promises';
import { validateEnv } from './config/env.js';
import { Bulbul } from './sarvam/bulbul.js';
import { SarvamChat } from './sarvam/chat.js';
import { callSarvam } from './sarvam/http.js';
import { Prism } from './sarvam/prism.js';
import { Saaras } from './sarvam/saaras.js';
import { Translator } from './sarvam/translate.js';
import { Vision } from './sarvam/vision.js';
import { findProblem } from './problems/problems.js';
import { NEW_PROGRESS, nextMove } from './sessions/next-move.js';
import { buildMessages } from './sessions/tutor-prompt.js';
import { LANGUAGE_CODES } from './languages/languages.js';

const SENTENCE = 'ஒரு array-ல ரெண்டு loop போட்டு every pair-ஐயும் check பண்ணுவேன்.';
const CHUNK_BYTES = 3200;
const CHUNK_MS = 100;

process.loadEnvFile('.env');
const env = validateEnv(process.env);
const options = { apiKey: env.SARVAM_API_KEY, baseUrl: env.SARVAM_BASE_URL };
const since = (start: number) => `${Math.round(performance.now() - start)} ms`;

let start = performance.now();
const voices = await Promise.allSettled(
  LANGUAGE_CODES.map((language) => new Bulbul(options).speak('OK', language)),
);
for (const [index, voice] of voices.entries()) {
  if (voice.status === 'rejected') {
    console.error(`✗ Bulbul ${LANGUAGE_CODES[index]}: ${String(voice.reason)}`);
    process.exitCode = 1;
  }
}
console.log(
  `Bulbul v4 Flash: ${voices.filter(({ status }) => status === 'fulfilled').length} of ${voices.length} voices work (${since(start)})`,
);

const { audios } = await callSarvam<{ audios: string[] }>(
  options,
  '/text-to-speech',
  {
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      text: SENTENCE,
      language_code: 'ta-IN',
      model: 'bulbul:v4-flash',
      speaker: 'nila_ta_customer',
      output_audio_codec: 'linear16',
      speech_sample_rate: 16000,
    }),
    timeoutMs: 15_000,
  },
);
const audio = Buffer.from(audios[0], 'base64');
// The docs don't say whether linear16 comes with a WAV header.
const pcm =
  audio.toString('latin1', 0, 4) === 'RIFF' ? audio.subarray(44) : audio;

const saaras = new Saaras(options);
let partials = 0;
const listener = saaras.listen(() => (partials += 1));
listener.start();
for (let offset = 0; offset < pcm.length; offset += CHUNK_BYTES) {
  listener.push(pcm.subarray(offset, offset + CHUNK_BYTES));
  await new Promise((resolve) => setTimeout(resolve, CHUNK_MS));
}
start = performance.now();
const heard = await listener.stop();
listener.close();
console.log(
  `Saaras v4 realtime: ${partials} partials, final after ${since(start)}: "${heard.text}" (${heard.language ?? 'no language'})`,
);
if (partials === 0) {
  console.error(
    '✗ No partials arrived, so the text came from the REST fallback',
  );
  process.exitCode = 1;
}

const problem = findProblem('two-sum')!;
const learner = {
  role: 'learner' as const,
  text: heard.text || SENTENCE,
  language: 'ta-IN' as const,
};
start = performance.now();
const judgement = await new Prism(options).judge({
  problem: problem.notes,
  question: 'How would you start?',
  earlier: [],
  text: learner.text,
});
console.log(`Sarvam Prism: ${JSON.stringify(judgement)} (${since(start)})`);

const { move, progress } = nextMove(NEW_PROGRESS, {
  mode: 'practice',
  judgement,
  sentCode: false,
  timeUp: false,
});
start = performance.now();
const reply = await new SarvamChat(options).reply(
  buildMessages({
    problem,
    mode: 'practice',
    move,
    progress,
    language: 'ta-IN',
    turns: [learner],
  }),
  'check-sarvam',
);
console.log(`Sarvam 105B, ${move}: "${reply}" (${since(start)})`);

start = performance.now();
const english = await new Translator(options).toEnglish(SENTENCE, 'ta-IN');
console.log(`Sarvam Translate: "${english}" (${since(start)})`);

start = performance.now();
const code = await new Vision(options).readCode(
  await readFile('test/fixtures/handwritten-code.jpg'),
  'image/jpeg',
);
console.log(`Sarvam Vision (${since(start)}):\n${code}`);
