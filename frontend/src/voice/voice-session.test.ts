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
    createSession: vi.fn(async () => ({ sessionId: "s1", tutor: tutor("hi") })),
    addTurn: vi.fn(async (_id: string, text: string) => ({
      learner: { ...tutor(text), role: "learner" as const },
      tutor: tutor("reply"),
    })),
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
    expect(t.api.addTurn).toHaveBeenCalledWith(
      "s1",
      "array-la oru loop",
      "ml-IN",
    );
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
    expect(t.api.addTurn).toHaveBeenCalledWith("s1", "hello", undefined);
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
});
