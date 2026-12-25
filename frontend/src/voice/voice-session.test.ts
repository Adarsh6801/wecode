import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, type Turn } from "@/lib/api";
import type { CaptionHandlers } from "./captions";
import type { UtteranceHandlers } from "./utterance-gate";
import { VoiceSession } from "./voice-session";

const tutor = (text: string): Turn => ({
  role: "tutor",
  text,
  language: "ta-IN",
  audio: ["/a"],
});

function setup() {
  let mic!: UtteranceHandlers;
  let captionHandlers!: CaptionHandlers;
  let saved = 0;
  let finishPlaying: () => void = () => undefined;
  const captions = {
    start: vi.fn(),
    audio: vi.fn(),
    stop: vi.fn(),
    close: vi.fn(),
  };
  const microphone = {
    mode: "conversation" as "conversation" | "hold",
    open: vi.fn(async (handlers: UtteranceHandlers) => void (mic = handlers)),
    resume: vi.fn(async () => undefined),
    pause: vi.fn(async () => undefined),
    press: vi.fn(() => mic.onStart()),
    release: vi.fn(() => mic.onEnd()),
    close: vi.fn(async () => undefined),
  };
  const player = {
    unlock: vi.fn(),
    play: vi.fn(
      () => new Promise<void>((resolve) => (finishPlaying = resolve)),
    ),
    stop: vi.fn(() => finishPlaying()),
  };
  const api = {
    createSession: vi.fn(async () => ({
      sessionId: "s1",
      tutor: { ...tutor("hi"), index: 0 },
    })),
    addTurn: vi.fn(
      async (_id: string, turn: { text: string; code?: string }) => {
        const index = (saved += 2);
        return {
          learner: {
            ...tutor(turn.text),
            role: "learner" as const,
            code: turn.code,
            index: index - 1,
          },
          tutor: { ...tutor("reply"), index },
        };
      },
    ),
    english: vi.fn(async () => ({ english: "in English" })),
    verdict: vi.fn(async () => ({ verdict: "partly" as const })),
    readPhoto: vi.fn(async () => ({ code: "x = 1" })),
  };
  const session = new VoiceSession(
    {
      api,
      microphone,
      player,
      createCaptions: (_, handlers) => {
        captionHandlers = handlers;
        return captions;
      },
    },
    "ta-IN",
  );
  const phase = (expected: string) =>
    vi.waitFor(() => expect(session.getState().phase).toBe(expected));
  return {
    session,
    api,
    microphone,
    player,
    captions,
    phase,
    get mic() {
      return mic;
    },
    get heard() {
      return captionHandlers;
    },
    /** Starts the session and lets the greeting finish. */
    async begin() {
      void session.start();
      await phase("speaking");
      finishPlaying();
      await phase("ready");
    },
  };
}

describe("VoiceSession", () => {
  let t: ReturnType<typeof setup>;
  beforeEach(() => (t = setup()));

  it("greets first and only then listens", async () => {
    void t.session.start();
    await t.phase("speaking");
    expect(t.player.unlock).toHaveBeenCalled();
    expect(t.microphone.resume).not.toHaveBeenCalled();
    t.player.stop();
    await t.phase("ready");
    expect(t.microphone.resume).toHaveBeenCalled();
  });

  it("runs a full turn: captions, reply, speech, then listens again", async () => {
    await t.begin();
    t.mic.onStart();
    t.heard.onPartial("array-la", "ml-IN");
    expect(t.session.getState()).toMatchObject({
      phase: "hearing",
      caption: "array-la",
      heardLanguage: "ml-IN",
    });
    t.mic.onEnd();
    expect(t.captions.stop).toHaveBeenCalled();
    expect(t.session.getState().phase).toBe("thinking");
    t.heard.onFinal("array-la oru loop", "ml-IN");
    await t.phase("speaking");
    expect(t.api.addTurn).toHaveBeenCalledWith("s1", {
      text: "array-la oru loop",
      language: "ml-IN",
    });
    expect(t.session.getState().turns.map(({ text }) => text)).toEqual([
      "hi",
      "array-la oru loop",
      "reply",
    ]);
    t.session.stopSpeaking();
    await t.phase("ready");
  });

  it("asks again when nothing was heard", async () => {
    await t.begin();
    t.mic.onStart();
    t.mic.onEnd();
    t.heard.onFinal("");
    expect(t.session.getState()).toMatchObject({
      phase: "ready",
      notice: "not_heard",
    });
    expect(t.api.addTurn).not.toHaveBeenCalled();
  });

  it("keeps going when the tutor or the audio fails", async () => {
    await t.begin();
    t.api.addTurn.mockRejectedValueOnce(new ApiError("out_of_credits"));
    await t.session.type("hello");
    expect(t.session.getState()).toMatchObject({
      phase: "ready",
      notice: "out_of_credits",
    });
    t.player.play.mockRejectedValueOnce(new Error("no audio"));
    await t.session.type("hello");
    expect(t.session.getState()).toMatchObject({
      phase: "ready",
      notice: "audio_failed",
    });
    expect(t.session.getState().turns.at(-1)?.text).toBe("reply");
  });

  it("falls back to typing when the microphone is blocked", async () => {
    t.microphone.open.mockRejectedValueOnce(new Error("denied"));
    await t.begin();
    expect(t.session.getState()).toMatchObject({
      hasMic: false,
      notice: "mic_blocked",
    });
    void t.session.type(" hello ");
    await t.phase("speaking");
    expect(t.api.addTurn).toHaveBeenCalledWith("s1", { text: "hello" });
  });

  it("only captures while the button is held in hold mode", async () => {
    await t.begin();
    t.session.press();
    expect(t.microphone.press).not.toHaveBeenCalled();
    t.session.setMode("hold");
    t.session.press();
    expect(t.session.getState().phase).toBe("hearing");
    t.session.release();
    expect(t.session.getState().phase).toBe("thinking");
  });

  it("stays quiet while muted", async () => {
    await t.begin();
    t.microphone.resume.mockClear();
    t.session.setMuted(true);
    expect(t.microphone.pause).toHaveBeenCalled();
    expect(t.microphone.resume).not.toHaveBeenCalled();
    t.session.setMuted(false);
    expect(t.microphone.resume).toHaveBeenCalled();
  });

  it("reports when the backend can't be reached, and lets go of the mic", async () => {
    t.api.createSession.mockRejectedValueOnce(new Error("offline"));
    await t.session.start();
    expect(t.session.getState().phase).toBe("failed");
    expect(t.microphone.close).toHaveBeenCalled();
  });

  it("ignores replies that arrive after it ends", async () => {
    await t.begin();
    const answered = t.session.type("hello");
    t.session.end();
    await answered;
    expect(t.player.play).toHaveBeenCalledTimes(1);
    expect(t.captions.close).toHaveBeenCalled();
  });

  it("adds the verdict and English after the reply", async () => {
    await t.begin();
    void t.session.type("hello");
    await vi.waitFor(() => {
      const [greeting, learner, reply] = t.session.getState().turns;
      expect(greeting.english).toBe("in English");
      expect(learner).toMatchObject({
        verdict: "partly",
        english: "in English",
      });
      expect(reply.english).toBe("in English");
    });
  });

  it("carries on when the verdict and English fail", async () => {
    t.api.english.mockRejectedValue(new Error("down"));
    t.api.verdict.mockRejectedValue(new Error("down"));
    await t.begin();
    void t.session.type("hello");
    await t.phase("speaking");
    expect(t.session.getState().notice).toBeUndefined();
  });

  it("only translates while English is shown", async () => {
    await t.begin();
    t.session.setShowEnglish(false);
    t.api.english.mockClear();
    void t.session.type("hello");
    await t.phase("speaking");
    expect(t.api.english).not.toHaveBeenCalled();
    t.session.setShowEnglish(true);
    expect(t.api.english).toHaveBeenCalledTimes(2);
  });

  it("stops listening while the code sheet is open, then sends the code", async () => {
    await t.begin();
    t.microphone.resume.mockClear();
    t.session.openCode();
    t.session.setMuted(false);
    expect(t.microphone.resume).not.toHaveBeenCalled();
    t.session.closeCode();
    expect(t.microphone.resume).toHaveBeenCalled();
    t.session.openCode();
    void t.session.sendCode("x = 1");
    await t.phase("speaking");
    expect(t.session.getState()).toMatchObject({ codeOpen: false });
    expect(t.session.getState().turns[1].code).toBe("x = 1");
  });
});
