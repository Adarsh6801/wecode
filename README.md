# WeCode

A Python and DSA tutor you talk to in the Indian language you think in. Explain
your idea out loud, mix in English words, switch languages mid-sentence, and the
tutor answers with the next question instead of the answer.

**[Try it live](https://wecode.devadarsh.xyz)** ·
**[Watch the demo video](https://drive.google.com/file/d/10mDSQPAsJIpZOXlFMbPh9rQIruFLnHQY/view?usp=sharing)**

The first visit can take up to a minute while the server wakes up. Use
headphones or a quiet room, and allow the microphone.

Built for the Learn a New Skill track of the Sarvam Year-End Hackathon,
December 25 to 30, 2026.

## What it does

- Pick one of 11 languages, choose a problem, tap Start once, then just talk.
- **Voice control on every screen**: tap the microphone once, then say "Week 6
  open பண்ணு", "Two Sum start", "read my score" or "go home", in any of the
  languages. "Help" shows what you can say on that screen.
- **Score, streak and 12-week map**: each session is scored out of 5 on
  approach, complexity, communication and code, and the home screen shows your
  streak and how much of each week you have solved.
- **Problem library**: 141 problems over 12 weeks, with search. The tutor can
  teach all of them: 14 from notes written by hand, and 127 from automatic
  notes, which are labelled in the app.
- **Problem statements in your language**, with the English one tap away.
- **Practice** goes from idea to time complexity to code to a spoken summary.
  Help grows with each miss, and the answer comes only if you ask twice or stay
  stuck.
- **Mock interview** has a 15-minute clock, no hints and no labels.
- **Conversation mode** finds where each phrase starts and ends on the device.
  **Hold to talk** is there for noisy rooms.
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
| Sarvam Prism | Judges each answer and piece of code, hears when you want a hint or to stop, and rates how clearly you explained | [`prism.ts`](backend/src/sarvam/prism.ts) |
| Sarvam Translate | Problem statements, English subtitles, and the tutor's memory across a language switch | [`translate.ts`](backend/src/sarvam/translate.ts) |
| Sarvam Vision (Document AI) | Reads photos of handwritten code | [`vision.ts`](backend/src/sarvam/vision.ts) |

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

## Tests

```sh
cd backend && npm test && npm run test:e2e   # e2e needs MongoDB running
cd frontend && npm test && npm run lint
```
