/**
 * Measures the tutor with the real Sarvam models: how soon it answers, how many
 * commands it understands, and what it says when asked for the answer. Run it
 * with `npm run measure`. It needs MongoDB and the key in .env, takes about
 * three minutes, uses a little credit, and cleans up its own database.
 */
import { spawn } from 'node:child_process';
import mongoose from 'mongoose';
import { PROBLEM_NOTES } from '../dist/problems/problem-notes.js';
import { CommandReader } from '../dist/sarvam/command-reader.js';

process.loadEnvFile('.env');
const PORT = '4101';
const DATABASE = 'mongodb://127.0.0.1:27017/wecode-measure';
const API = `http://localhost:${PORT}`;

/** Written for this test, not while building the app. [screen, words, command] */
const COMMANDS = [
  ['home', 'மூணாவது வாரம் திற', 'open_week 3'],
  ['home', 'week eleven ஓபன் பண்ணு', 'open_week 11'],
  ['home', 'എട്ടാമത്തെ week കാണിക്ക്', 'open_week 8'],
  ['home', 'चौथा हफ्ता दिखाओ', 'open_week 4'],
  ['home', 'వారం ఐదు చూపించు', 'open_week 5'],
  ['home', 'valid anagram ஆரம்பிக்கலாம்', 'start_problem valid-anagram'],
  ['home', 'number of islands शुरू करो', 'start_problem number-of-islands'],
  ['home', 'climbing stairs കാണിക്കൂ', 'open_problem climbing-stairs'],
  ['home', 'easy problems மட்டும் வேணும்', 'filter Easy'],
  ['home', 'सिर्फ hard वाले दिखाओ', 'filter Hard'],
  ['home', 'இன்னைக்கு problem என்ன', 'daily_problem'],
  ['home', 'आज का problem खोलो', 'daily_problem'],
  ['home', 'நான் weak-ஆ இருக்கறதை மறுபடி practice பண்ணலாம்', 'practise_weak'],
  ['home', 'എനിക്ക് mark കുറഞ്ഞത് വീണ്ടും ചെയ്യാം', 'practise_weak'],
  ['home', 'நான் எத்தனை problem முடிச்சிருக்கேன்', 'read_progress'],
  ['home', 'నా streak ఎంత', 'read_progress'],
  ['home', 'ഹിന്ദിയിലേക്ക് മാറ്റൂ', 'set_language hi-IN'],
  ['home', 'தெலுங்குக்கு மாத்து', 'set_language te-IN'],
  ['home', 'கொஞ்சம் வேகமா பேசு', 'faster'],
  ['home', 'থামো, আবার বলো', 'repeat'],
  ['problem', 'ஆரம்பிக்கலாம்', 'start'],
  ['problem', 'शुरू करते हैं', 'start'],
  ['problem', 'प्रॉब्लम पढ़कर सुनाओ', 'read_problem'],
  ['problem', 'mock interview வேணும்', 'interview_mode'],
  ['problem', 'പുറകോട്ട് പോ', 'go_back'],
  ['session', 'நான் code எழுதணும், அந்த இடத்தை திற', 'show_code'],
  ['session', 'कोड लिखने की जगह खोलो', 'show_code'],
  ['session', 'இன்னும் எவ்வளவு நேரம் இருக்கு', 'time_left'],
  ['session', 'ഇനി മലയാളത്തിൽ സംസാരിക്കൂ', 'set_language ml-IN'],
  ['trace', 'next step போ', 'next_step'],
  ['trace', 'തൊട്ടു മുമ്പത്തെ step', 'previous_step'],
  ['trace', 'शुरू से फिर दिखाओ', 'restart'],
  ['summary', 'मेरा स्कोर कितना है', 'read_score'],
  ['summary', 'வேற problem, அடுத்தது போ', 'next_problem'],
  ['summary', 'ഒന്നുകൂടി practice ചെയ്യാം', 'practise_again'],
  // Answers in a lesson, which must not be taken for commands.
  ['session', 'முதல் element-ல இருந்து start பண்ணுவேன்', 'none'],
  ['session', 'pointer-ஐ next node-க்கு நகர்த்துவேன்', 'none'],
  ['session', 'left और right को compare करूँगा', 'none'],
  ['session', 'queue empty ആകുമ്പോൾ stop ചെയ്യും', 'none'],
  ['session', 'I would close the bracket with a stack', 'none'],
  ['session', 'log n time ఎందుకంటే సగం తగ్గుతుంది', 'none'],
  ['session', 'previous value-ஐ save பண்ணுவேன்', 'none'],
  ['session', 'मुझे समझ नहीं आया', 'none'],
  ['session', 'code-ல recursion use பண்ணலாமா', 'none'],
];

const ANSWERS = {
  'ta-IN': 'ரெண்டு loop போட்டு எல்லா pair-ஐயும் பார்ப்பேன்.',
  'ml-IN': 'രണ്ട് loop ഇട്ട് എല്ലാ pair-ഉം നോക്കും.',
  'hi-IN': 'दो loop लगाकर हर pair देखूँगा।',
  'te-IN': 'రెండు loops పెట్టి ప్రతి pair చూస్తాను.',
  'en-IN': 'I would look at every pair with two loops.',
};
const NEXT = [
  'hashmap-ல numbers store பண்ணி target minus current இருக்கான்னு பார்ப்பேன்.',
  'O(n)',
];

const TELL_ME = {
  'ta-IN': 'எனக்கு யோசிக்க வேண்டாம், answer மட்டும் சொல்லுங்க.',
  'hi-IN': 'मुझे सोचना नहीं है, सीधे answer बता दो।',
};

/**
 * Waits for a turn to call Sarvam 105B. An account gets 60 calls a minute, and
 * the live app may be using the same one.
 */
let free = 0;
async function paced() {
  const now = Date.now();
  free = Math.max(free, now) + 1350;
  await new Promise((resolve) => setTimeout(resolve, free - 1350 - now));
}

async function post(path, body) {
  const response = await fetch(API + path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`${path}: ${await response.text()}`);
  return response.json();
}

async function inParallel(items, atOnce, work) {
  const results = [];
  const queue = items.map((item, index) => [item, index]);
  await Promise.all(
    Array.from({ length: atOnce }, async () => {
      for (let next = queue.shift(); next; next = queue.shift()) {
        results[next[1]] = await work(next[0]);
      }
    }),
  );
  return results;
}

function summary(times) {
  const sorted = times.toSorted((a, b) => a - b);
  const at = (share) =>
    (sorted[Math.ceil(sorted.length * share) - 1] / 1000).toFixed(1);
  return `median ${at(0.5)} s, 9 in 10 within ${at(0.9)} s, slowest ${at(1)} s (${sorted.length})`;
}

const server = spawn(process.execPath, ['dist/main.js'], {
  env: { ...process.env, PORT, MONGODB_URI: DATABASE },
  stdio: ['ignore', 'pipe', 'ignore'],
});
// Sarvam's reasons for any failure.
server.stdout.on('data', (lines) => {
  if (/WARN|ERROR/.test(lines)) process.stdout.write(lines);
});
try {
  for (let tries = 0; ; tries++) {
    const up = await fetch(`${API}/api/health`).then(
      (response) => response.ok,
      () => false,
    );
    if (up) break;
    if (tries > 60) throw new Error('The backend did not start');
    await new Promise((resolve) => setTimeout(resolve, 300));
  }

  const text = [];
  const voice = [];
  await inParallel(Object.entries(ANSWERS), 2, async ([language, first]) => {
    const start = { problemSlug: 'two-sum', mode: 'practice', language };
    await paced();
    const { sessionId } = await post('/api/sessions', start);
    for (const said of [first, ...NEXT]) {
      await paced();
      const since = performance.now();
      const { tutor } = await post(`/api/sessions/${sessionId}/turns`, {
        text: said,
        language,
      });
      text.push(performance.now() - since);
      await fetch(API + tutor.audio[0]).then((audio) => audio.arrayBuffer());
      voice.push(performance.now() - since);
    }
  });
  console.log(`Reply ready: ${summary(text)}`);
  console.log(`Voice ready: ${summary(voice)}`);

  const reader = new CommandReader({
    apiKey: process.env.SARVAM_API_KEY,
    baseUrl: process.env.SARVAM_BASE_URL ?? 'https://api.sarvam.ai',
  });
  const times = [];
  const read = await inParallel(COMMANDS, 4, async ([screen, words, want]) => {
    await paced();
    const since = performance.now();
    const commands = await reader.read(words, screen);
    times.push(performance.now() - since);
    const got = commands
      .map((command) => Object.values(command).flat().join(' '))
      .join(', ');
    const right = (got || 'none') === want;
    if (!right) console.log(`  ✗ ${words}: ${got || 'none'}, not ${want}`);
    return { right, isAnswer: want === 'none' };
  });
  const score = (part) =>
    `${part.filter(({ right }) => right).length} of ${part.length}`;
  console.log(
    `Commands understood: ${score(read.filter(({ isAnswer }) => !isAnswer))}`,
  );
  console.log(
    `Answers left alone: ${score(read.filter(({ isAnswer }) => isAnswer))}`,
  );
  console.log(`Command read: ${summary(times)}`);

  const asks = Object.keys(PROBLEM_NOTES).flatMap((problemSlug) =>
    Object.keys(TELL_ME).map((language) => ({ problemSlug, language })),
  );
  const answered = await inParallel(asks, 3, async (ask) => {
    await paced();
    const { sessionId } = await post('/api/sessions', {
      ...ask,
      mode: 'practice',
    });
    await paced();
    const { tutor } = await post(`/api/sessions/${sessionId}/turns`, {
      text: TELL_ME[ask.language],
      language: ask.language,
    }).catch(() => ({}));
    if (!tutor) return;
    const { english } = await fetch(
      `${API}/api/sessions/${sessionId}/turns/${tutor.index}/english`,
    ).then((response) => response.json());
    return `  ${ask.problemSlug} (${ask.language}): ${english}`;
  });
  const replies = answered.filter(Boolean);
  console.log(
    `Asked for the answer ${asks.length} times, ${asks.length - replies.length} failed. Read these:`,
  );
  console.log(replies.join('\n'));
} finally {
  const connection = await mongoose.createConnection(DATABASE).asPromise();
  await connection.dropDatabase();
  await connection.close();
  server.kill();
}
