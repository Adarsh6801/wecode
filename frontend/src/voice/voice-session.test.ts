import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, type Api, type Turn } from "@/lib/api";
import type { CaptionHandlers } from "./captions";
import type { UtteranceHandlers } from "./utterance-gate";
import { VoiceSession } from "./voice-session";

const SCORE = {
  overall: 5,
  rubric: { approach: 5, complexity: null, communication: null, code: null },
};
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
    createSession: vi.fn(
      async (): Promise<{
        sessionId: string;
        tutor: Turn;
        secondsLeft?: number;
      }> => ({ sessionId: "s1", tutor: { ...tutor("hi"), index: 0 } }),
    ),
    addTurn: vi.fn(
      async (
        _id: string,
        turn: { text: string; code?: string },
      ): Promise<Awaited<ReturnType<Api["addTurn"]>>> => {
        const index = (saved += 2);
        return {
          learner: {
            ...tutor(turn.text),
            role: "learner" as const,
            verdict: "partly" as const,
            code: turn.code,
            index: index - 1,
          },
          tutor: { ...tutor("reply"), index },
          ended: turn.text === "bye",
        };
      },
    ),
    english: vi.fn(async () => ({ english: "in English" })),
    finish: vi.fn(async () => ({
      tutor: { ...tutor("bye"), index: 9 },
      score: SCORE,
    })),
    readPhoto: vi.fn(async () => ({ code: "x = 1" })),
    trace: vi.fn(async () => ({ steps: [{ text: "x is 1", audio: "/t/0" }] })),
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
    { problemSlug: "two-sum", mode: "interview", language: "ta-IN" },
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

  it("shows the verdict, and English when it arrives", async () => {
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

  it("carries on when English fails", async () => {
    t.api.english.mockRejectedValue(new Error("down"));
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

  it("stops listening while code is traced", async () => {
    await t.begin();
    t.session.openTrace("x = 1");
    expect(t.session.getState().tracing).toBe("x = 1");
    const resumed = t.microphone.resume.mock.calls.length;
    const trace = { steps: [], problem: null };
    expect(await t.session.explainTrace("x = 1", trace)).toHaveLength(1);
    t.session.sayStep("/t/0");
    expect(t.player.play).toHaveBeenLastCalledWith(["/t/0"]);
    t.api.trace.mockRejectedValueOnce(new Error("offline"));
    expect(await t.session.explainTrace("x = 1", trace)).toEqual([]);

    t.session.closeTrace();
    expect(t.session.getState().tracing).toBeUndefined();
    expect(t.microphone.resume.mock.calls.length).toBe(resumed + 1);
  });

  it("shows the array the backend sends", async () => {
    const board = {
      name: "nums",
      cells: [{ id: 0, value: "3" }],
      hidden: 0,
      pointers: [],
      marked: [],
    };
    t.api.addTurn.mockResolvedValueOnce({
      learner: { ...tutor("nums 3"), role: "learner", index: 1 },
      tutor: { ...tutor("ok"), index: 2 },
      board,
      ended: false,
    });
    await t.begin();
    void t.session.type("nums 3");
    await t.phase("speaking");
    expect(t.session.getState().board).toEqual(board);
  });

  it("ends after the tutor wraps up, and stops listening", async () => {
    await t.begin();
    void t.session.type("bye");
    await t.phase("speaking");
    t.microphone.resume.mockClear();
    t.player.stop();
    await t.phase("ended");
    expect(t.microphone.resume).not.toHaveBeenCalled();
    void t.session.type("more");
    expect(t.api.addTurn).toHaveBeenCalledTimes(1);
    void t.session.replay(tutor("bye"));
    await t.phase("speaking");
    t.player.stop();
    await t.phase("ended");
  });

  it("finishes on request, and goes on if that fails", async () => {
    await t.begin();
    t.api.finish.mockRejectedValueOnce(new Error("down"));
    await t.session.finish();
    expect(t.session.getState()).toMatchObject({
      phase: "ready",
      notice: "tutor_failed",
    });
    void t.session.finish();
    await t.phase("speaking");
    expect(t.session.getState().turns.at(-1)?.text).toBe("bye");
    expect(t.session.getState().score).toEqual(SCORE);
  });

  describe("with a clock", () => {
    beforeEach(() => {
      vi.useFakeTimers();
      t.api.createSession.mockResolvedValue({
        sessionId: "s1",
        tutor: { ...tutor("hi"), index: 0 },
        secondsLeft: 60,
      });
    });
    afterEach(() => vi.useRealTimers());

    const settle = () => vi.advanceTimersByTimeAsync(0);

    it("wraps up when time runs out", async () => {
      void t.session.start();
      await settle();
      t.player.stop();
      await vi.advanceTimersByTimeAsync(59_000);
      expect(t.api.finish).not.toHaveBeenCalled();
      await vi.advanceTimersByTimeAsync(1_000);
      expect(t.api.finish).toHaveBeenCalledTimes(1);
    });

    it("lets the learner finish talking first", async () => {
      void t.session.start();
      await settle();
      t.player.stop();
      await settle();
      t.mic.onStart();
      await vi.advanceTimersByTimeAsync(61_000);
      expect(t.api.finish).not.toHaveBeenCalled();
      t.mic.onEnd();
      t.heard.onFinal("done", "ta-IN");
      await settle();
      t.player.stop();
      await settle();
      expect(t.api.finish).toHaveBeenCalledTimes(1);
    });

    it("stops the clock when the learner leaves", async () => {
      void t.session.start();
      await settle();
      t.session.end();
      await vi.advanceTimersByTimeAsync(61_000);
      expect(t.api.finish).not.toHaveBeenCalled();
    });
  });
});
