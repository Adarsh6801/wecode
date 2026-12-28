/**
 * Saves a voice for the tutor from a recording, and prints the setting that
 * turns it on: `npm run clone:voice -- my-voice.wav ta-IN`. Use 10 to 15
 * seconds of one person talking somewhere quiet, and only a voice whose owner
 * agreed to it.
 */
import { readFile } from 'node:fs/promises';
import { basename, extname } from 'node:path';
import { validateEnv } from './config/env.js';
import { callSarvam } from './sarvam/http.js';

const TYPES: Record<string, string> = {
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.flac': 'audio/flac',
  '.opus': 'audio/opus',
  '.aac': 'audio/aac',
};

const [path, language = 'ta-IN'] = process.argv.slice(2);
const type = path && TYPES[extname(path).toLowerCase()];
if (!type) {
  console.error(
    `Name a recording (${Object.keys(TYPES).join(', ')}) and its language, for example: npm run clone:voice -- my-voice.wav ta-IN`,
  );
  process.exit(1);
}

process.loadEnvFile('.env');
const env = validateEnv(process.env);
const form = new FormData();
form.set('file', new Blob([await readFile(path)], { type }), basename(path));
form.set('name', 'WeCode tutor');
form.set('language', language);
const { data } = await callSarvam<{
  data: { voice_id: string; reference_text?: string };
}>(
  { apiKey: env.SARVAM_API_KEY, baseUrl: env.SARVAM_BASE_URL },
  '/voices/create',
  { body: form, timeoutMs: 90_000 },
);
console.log(`Heard: ${data.reference_text ?? ''}`);
console.log('Add this to backend/.env, and to the settings of your host:');
console.log(`TUTOR_VOICE_ID=${data.voice_id}`);
