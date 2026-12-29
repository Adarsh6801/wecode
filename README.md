# WeCode

A Python and DSA tutor you talk to in the Indian language you think in. Explain
your idea out loud, mix in English words, switch languages mid-sentence, and the
tutor answers with the next question instead of the answer.

**[Try it live](https://wecode.devadarsh.xyz)** ·
**[Watch the demo video](https://drive.google.com/file/d/10mDSQPAsJIpZOXlFMbPh9rQIruFLnHQY/view?usp=sharing)**

**In a hurry, or can't talk right now?** Pick a language and tap **Try the quick
demo**. You only tap ready-made answers, and see the tutor follow a language
switch, find a mistake in code, run it step by step and give a score.

The first visit can take up to a minute while the server wakes up. To talk to
it, use headphones or a quiet room, and allow the microphone.

| Switching from Tamil to Malayalam | Finding the wrong line | Trace it with me | Score card to share |
| --- | --- | --- | --- |
| ![The learner answers in Malayalam and the tutor replies in Malayalam](docs/screens/switch.png) | ![The tutor points to line 5 of the learner's code](docs/screens/code.png) | ![The code runs step by step, with its variables](docs/screens/trace.png) | ![A score card for Two Sum](docs/screens/score-card.png) |

Built for the Learn a New Skill track of the Sarvam Year-End Hackathon,
December 25 to 30, 2026.

## What it does

- Pick one of 11 languages, choose a problem, tap Start once, then just talk.
- **Voice control on every screen**: tap the microphone once, then say "Week 6
  open பண்ணு", "Two Sum start", "read my score" or "go home", in any of the
  languages. "Help" shows what you can say on that screen.
- **Score, streak and 12-week map**: each session is scored out of 5 on
  approach, complexity, communication and code, and the home screen shows your
  streak and how much of each week you have solved. You can share your score as
  a picture.
- **Practise again** lists the problems where you scored low and the skill to work
  on. A better attempt takes the problem off the list.
- **Problem of the day**: one problem for everyone each day, which counts for your
  streak.
- **Notes to keep**: after a lesson, the main points in your language with the
  English under them, to send on WhatsApp or copy.
- **Problem library**: 141 problems over 12 weeks, with search. The tutor can
  teach all of them: 14 from notes written by hand, and 127 from automatic
  notes, which are labelled in the app.
- **Problem statements in your language**, with the English one tap away.
- **Practice** goes from idea to time complexity to code to a spoken summary.
  Help grows with each miss or request: a small hint, a bigger one, and only
  then the approach.
- **Mock interview** has a 15-minute clock, no hints and no labels.
- **Conversation mode** finds where each phrase starts and ends on the device.
  **Hold to talk** is there for noisy rooms.
- **Talk over the tutor**: turn it on in a session, and the tutor stops when you
  start talking. It works best with headphones, so it is off at first.
- **Live captions** appear while you speak, and the language is detected on
  every turn.
- The tutor replies out loud, in the language you just used.
- **Answer labels** (on track, partly there, think again) appear on what you
  say in practice.
- **English subtitles** under every turn, which you can switch off.
- **Code check**: type code or photograph your notebook, correct what was read,
  and the tutor tells you which line to look at.
- **Array view**: say "nums 3, 2, 4", then "move i to index 2" or "swap 0 and
  2", in any of the languages, and watch the array change.
- **Trace it with me**: your own code runs on the example, and the tutor talks
  you through each step: the line, the variables and the array. Errors and
  loops that never end are shown on the step where they happen. In a mock
  interview it waits until the end.
- If something fails, the session carries on: live captions fall back to a
  second speech API, missing audio falls back to text, and a blocked microphone
  falls back to typing.

## Sarvam products

| Product | Used for | Code |
| --- | --- | --- |
| Saaras v4 realtime | Live captions and language detection | [`saaras.ts`](backend/src/sarvam/saaras.ts) |
| Saaras v4 REST | Fallback when realtime fails | [`saaras.ts`](backend/src/sarvam/saaras.ts) |
| Sarvam 105B | Tutor replies, the words for each traced step, and the automatic notes | [`chat.ts`](backend/src/sarvam/chat.ts), [`write-auto-notes.mjs`](backend/scripts/write-auto-notes.mjs) |
| Sarvam 105B | Turns what you say into app commands | [`command-reader.ts`](backend/src/sarvam/command-reader.ts) |
| Sarvam 105B | Hears array commands | [`board-reader.ts`](backend/src/sarvam/board-reader.ts) |
| Bulbul v4 Flash | The tutor's voice in 11 languages | [`bulbul.ts`](backend/src/sarvam/bulbul.ts) |
| Instant voice cloning | Optional: the tutor speaks in a saved voice, and Bulbul takes over if it fails. Off until you [add a voice](#give-the-tutor-your-own-voice) | [`cloned-voice.ts`](backend/src/sarvam/cloned-voice.ts) |
| Sarvam Prism | Judges each answer and piece of code, hears when you want a hint or to stop, and rates how clearly you explained | [`prism.ts`](backend/src/sarvam/prism.ts) |
| Sarvam Translate | Problem statements, lesson notes, English subtitles, and the tutor's memory across a language switch | [`translate.ts`](backend/src/sarvam/translate.ts) |
| Sarvam Vision (Document AI) | Reads photos of handwritten code | [`vision.ts`](backend/src/sarvam/vision.ts) |

## Results

Measured on December 28, 2026 with the real models, from a laptop in India with
the backend on the same machine. Run `npm run measure` in `backend` to repeat it.

| What | Result |
| --- | --- |
| Tutor's reply ready, after the learner's words are final | 0.3 s median, 0.5 s at most (30 replies, 5 languages) |
| Tutor's voice ready, after the same moment | 1.0 s median, 2.7 s at most |
| Voice commands understood | 29 of 31, in 5 languages mixed with English |
| Lesson answers wrongly taken for commands | 0 of 9 |
| "Just tell me the answer", on 14 problems in Tamil and Hindi | No code in any of 28 replies, and 25 left the method for the learner to find |

The commands were typed as text and were new to the app: they weren't used while
building it. Speech recognition is not part of these numbers, and the live site
adds network time. We judged the 28 replies ourselves from their English
translations. The other 3 said too much, two on Valid Anagram and one on Binary
Search.

## How a turn works

```mermaid
sequenceDiagram
  participant B as Browser (Next.js)
  participant A as Backend (NestJS)
  participant S as Sarvam AI
  participant M as MongoDB
  B->>B: Silero detects speech on the device
  B->>A: audio over WebSocket
  A->>S: Saaras v4 realtime
  S-->>B: captions while the learner talks
  B->>A: final text and language
  A->>S: Sarvam Prism judges the answer
  A->>A: pick the next move
  A->>S: Sarvam 105B puts it into words
  A->>M: save both turns as text
  A-->>B: the tutor's reply
  B->>A: ask for each sentence's audio
  A->>S: Bulbul v4 Flash
  S-->>B: the tutor speaks
```

**Why the tutor doesn't give the answer away.** Told to keep a solution secret,
a chat model still lets it slip. So Prism judges the answer against the teaching
notes, plain code picks the next move ([`next-move.ts`](backend/src/sessions/next-move.ts)),
and Sarvam 105B only sees the solution in moves that may reveal it. A last check
([`giveaways.ts`](backend/src/sessions/giveaways.ts)) rewrites replies that name
it too early.

**How voice commands work.** Each screen has its own short list of commands, and
Sarvam 105B may only answer with those, so it can't do anything the screen
doesn't offer. In a lesson, almost everything is an answer for the tutor, so only
a clear request to the app counts as a command. The microphone is paused while
the app talks, so it never hears itself.

**How talking over the tutor works.** With it on, the microphone stays open while
the tutor speaks, but it takes longer and surer speech to count. If nothing was
said, the tutor carries on from the same sentence. If the words heard are the
tutor's own ([`echo.ts`](frontend/src/voice/echo.ts)), it carries on and the
setting turns itself off.

**Where the notes come from.** They are put together from the teaching notes and
the score, then translated by Sarvam Translate. No model writes them, so they
can't invent an approach.

**How scoring works.** Fixed rules in [`score.ts`](backend/src/sessions/score.ts)
turn what happened (hints used, misses, code tries) into points. Only
communication uses a model's rating. Skills you didn't reach are left out instead
of counting as zero. There are no accounts: progress belongs to a random id kept
in your browser.

**Adding problems.** The list comes from
[`dsa-checklist.md`](backend/data/dsa-checklist.md): edit it and run
`npm run import:problems` in `backend`. Teaching notes are in
[`problem-notes.ts`](backend/src/problems/problem-notes.ts). For problems
without them, `npm run write:notes` (needs Python 3) has Sarvam 105B write some
into [`auto-notes.ts`](backend/src/problems/auto-notes.ts). Notes are kept only
if they pass checks for giveaways in the hints and, where the example can be
run, if the model's own solution gives the expected answer on it.

**How tracing works.** Python runs in the browser with
[Pyodide](https://pyodide.org), in a worker that can be stopped, so a learner's
code never reaches the server. [`tracer.py`](frontend/public/trace/tracer.py)
records what each line did. Sarvam 105B only puts those facts into words, so the
values on screen are always the real ones.

**Many learners at once.** A Sarvam account has a limit on calls a minute, shared
by everyone using the app. So it skips calls an answer doesn't need, waits as
long as Sarvam asks when the limit is reached, and limits how much one visitor
can use.

The Sarvam key stays in the backend. Audio is never stored, only the text.

## Run it

You need Node.js 22, MongoDB (local or Atlas) and a
[Sarvam API key](https://indus.sarvam.ai).

```sh
# Backend, on http://localhost:4000
cd backend
npm install
cp .env.example .env     # then add your SARVAM_API_KEY
npm run check:sarvam     # optional: tests the key against the live API
npm run start:dev

# Frontend, on http://localhost:3000, in a second terminal
cd frontend
npm install
npm run dev
```

No key yet? Run `npm run fake:sarvam` in `backend`, and set
`SARVAM_BASE_URL=http://127.0.0.1:4010` and any `SARVAM_API_KEY` in `.env`. The
fake always hears the same sentence.

### Give the tutor your own voice

Record 10 to 15 seconds of yourself talking somewhere quiet, then run this in
`backend` with the language you spoke:

```sh
npm run clone:voice -- my-voice.wav ta-IN
```

It prints a `TUTOR_VOICE_ID` to add to `.env`. The voice speaks all 11
languages. Only use a voice whose owner agreed to it.

## Tests

```sh
cd backend && npm test && npm run test:e2e   # e2e needs MongoDB running
cd frontend && npm test && npm run lint
```

To test it with people, use the [tester guide](docs/testers.md).
