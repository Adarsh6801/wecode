# Pesu Code

A Python and DSA tutor you talk to in the Indian language you think in. Explain
your idea out loud, mix in English words, switch languages mid-sentence, and the
tutor answers with the next question instead of the answer.

Built for the Learn a New Skill track of the Sarvam Year-End Hackathon,
December 25 to 30, 2026.

## What works today (Day 1)

- Pick one of 11 languages, tap Start once, then just talk.
- **Conversation mode** finds where each phrase starts and ends on the device.
  **Hold to talk** is there for noisy rooms.
- **Live captions** appear while you speak, and the language is detected on
  every turn.
- The tutor replies out loud, in the language you just used.
- **Answer labels** (on track, partly there, think again) appear on what you
  say. After two misses in a row the tutor stops asking and gives a hint.
- **English subtitles** under every turn, which you can switch off.
- **Code check**: type code or photograph your notebook, correct what was read,
  and the tutor tells you which line to look at.
- If something fails, the session carries on: live captions fall back to a
  second speech API, missing audio falls back to text, and a blocked microphone
  falls back to typing.

Next: the problem library and Socratic tutor loop, then Trace it
with me, then voice control of every screen.

## Sarvam products

| Product | Used for | Code |
| --- | --- | --- |
| Saaras v4 realtime | Live captions and language detection | [`saaras.ts`](backend/src/sarvam/saaras.ts) |
| Saaras v4 REST | Fallback when realtime fails | [`saaras.ts`](backend/src/sarvam/saaras.ts) |
| Sarvam 105B | Tutor replies | [`chat.ts`](backend/src/sarvam/chat.ts) |
| Bulbul v4 Flash | The tutor's voice in 11 languages | [`bulbul.ts`](backend/src/sarvam/bulbul.ts) |
| Sarvam Prism | Judges each answer and piece of code | [`prism.ts`](backend/src/sarvam/prism.ts) |
| Sarvam Translate | English subtitles, and the tutor's memory across a language switch | [`translate.ts`](backend/src/sarvam/translate.ts) |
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
  A->>S: Sarvam 105B
  A->>M: save both turns as text
  A-->>B: the tutor's reply
  B->>A: ask for each sentence's audio
  A->>S: Bulbul v4 Flash
  S-->>B: the tutor speaks
```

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
