import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Command } from "@/commands/commands";
import { ApiError, type Turn, type TurnResult } from "@/lib/api";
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

function setup({
  demo,
  canInterrupt,
}: { demo?: boolean; canInterrupt?: boolean } = {}) {
  let mic!: UtteranceHandlers;
  let captionHandlers!: CaptionHandlers;
  let saved = 0;
  let finishPlaying: () => void = () => undefined;
  const captions = {
    start: vi.fn(),
    audio: vi.fn(),
    stop: vi.fn(),
    cancel: vi.fn(),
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
    play: vi.fn(() => {
      finishPlaying(); // a new clip cuts off the last one
      return new Promise<void>((resolve) => (finishPlaying = resolve));
    }),
    stop: vi.fn(() => finishPlaying()),
    changeRate: vi.fn(),
    finished: 0,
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
      ): Promise<TurnResult> => {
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
    readCommands: vi.fn(async (): Promise<{ commands: Command[] }> => ({
      commands: [],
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
    {
      problemSlug: "two-sum",
      mode: "interview",
      language: "ta-IN",
      demo,
      canInterrupt,
    },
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
    t.session.stopPlaying();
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
    t.api.createSession.mockRejectedValueOnce(new ApiError("daily_limit"));
    await t.session.start();
    expect(t.session.getState()).toMatchObject({
      phase: "failed",
      notice: "daily_limit",
    });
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

  /** Says something and lets the captions finish. */
  function say(text: string) {
    t.mic.onStart();
    t.mic.onEnd();
    t.heard.onFinal(text, "ta-IN");
  }

  it("sends code, even if it is hearing something", async () => {
    await t.begin();
    t.session.openCode();
    t.mic.onStart();
    void t.session.sendCode("x = 1");
    await t.phase("speaking");
    expect(t.captions.cancel).toHaveBeenCalled();
    expect(t.session.getState()).toMatchObject({ codeOpen: false });
    expect(t.session.getState().turns[1].code).toBe("x = 1");
  });

  it("runs a demo without a microphone, in the languages it is given", async () => {
    t = setup({ demo: true });
    void t.session.start();
    await t.phase("speaking");
    expect(t.microphone.open).not.toHaveBeenCalled();
    expect(t.session.getState()).toMatchObject({
      hasMic: false,
      notice: undefined,
    });
    // A tap doesn't wait for the tutor to finish.
    void t.session.type("two loops", "ml-IN");
    await vi.waitFor(() =>
      expect(t.api.addTurn).toHaveBeenCalledWith("s1", {
        text: "two loops",
        language: "ml-IN",
      }),
    );
  });

  it("finishes at once, even while something is being said", async () => {
    await t.begin();
    void t.session.play(["/confirm"]);
    await t.phase("speaking");
    void t.session.finish();
    await vi.waitFor(() => expect(t.api.finish).toHaveBeenCalledWith("s1"));
    await t.phase("speaking");
    t.player.stop();
    await t.phase("ended");
  });

  describe("talking over the tutor", () => {
    const REPLY = "ஒரு hashmap use பண்ணி பார்க்கலாம் சரியா";
    const speaking = async (canInterrupt = true) => {
      t = setup({ canInterrupt });
      t.api.createSession.mockResolvedValue({
        sessionId: "s1",
        tutor: { ...tutor(REPLY), audio: ["/a", "/b", "/c"], index: 0 },
      });
      void t.session.start();
      await t.phase("speaking");
    };

    it("stops the tutor and takes what they said as an answer", async () => {
      await speaking();
      expect(t.microphone.resume).toHaveBeenCalledWith(true);
      t.mic.onStart();
      expect(t.player.stop).toHaveBeenCalled();
      expect(t.session.getState().phase).toBe("hearing");
      t.mic.onEnd();
      t.heard.onFinal("O(n) தான்", "ta-IN");
      await vi.waitFor(() =>
        expect(t.api.addTurn.mock.calls[0][1].text).toBe("O(n) தான்"),
      );
    });

    it("carries on from the same sentence when it was only a noise", async () => {
      await speaking();
      t.player.finished = 1;
      t.mic.onStart();
      t.mic.onEnd();
      t.heard.onFinal("");
      await t.phase("speaking");
      expect(t.player.play).toHaveBeenLastCalledWith(["/b", "/c"]);
      expect(t.session.getState().canInterrupt).toBe(true);
      expect(t.api.addTurn).not.toHaveBeenCalled();
    });

    it("turns itself off when it hears the tutor's own voice", async () => {
      await speaking();
      t.microphone.resume.mockClear();
      t.mic.onStart();
      t.mic.onEnd();
      t.heard.onFinal("hashmap use பண்ணி பார்க்கலாம்", "ta-IN");
      await t.phase("speaking");
      expect(t.session.getState()).toMatchObject({
        canInterrupt: false,
        notice: "heard_itself",
      });
      expect(t.microphone.resume).not.toHaveBeenCalled();
      expect(t.api.addTurn).not.toHaveBeenCalled();
    });

    it("is off unless they turn it on, and in hold mode", async () => {
      await speaking(false);
      expect(t.microphone.resume).not.toHaveBeenCalled();
      t.mic.onStart();
      expect(t.session.getState().phase).toBe("speaking");
    });

    it("lets the tutor finish the last words of a session", async () => {
      t = setup({ canInterrupt: true });
      await t.begin();
      void t.session.finish();
      await t.phase("speaking");
      t.mic.onStart();
      expect(t.session.getState().phase).toBe("speaking");
    });
  });

  it("speaks a traced step without hearing itself", async () => {
    await t.begin();
    t.session.openTrace("x = 1");
    expect(t.session.getState().tracing).toBe("x = 1");
    const trace = { steps: [], problem: null };
    expect(await t.session.explainTrace("x = 1", trace)).toHaveLength(1);
    t.api.trace.mockRejectedValueOnce(new Error("offline"));
    expect(await t.session.explainTrace("x = 1", trace)).toEqual([]);

    t.microphone.resume.mockClear();
    void t.session.play(["/t/0"]);
    await t.phase("speaking");
    // The next step cuts off this one, and only its end resumes listening.
    void t.session.play(["/t/1"]);
    await vi.waitFor(() =>
      expect(t.player.play).toHaveBeenLastCalledWith(["/t/1"]),
    );
    expect(t.microphone.resume).not.toHaveBeenCalled();
    t.session.stopPlaying();
    await t.phase("ready");
    expect(t.microphone.resume).toHaveBeenCalledTimes(1);
    t.session.closeTrace();
    expect(t.session.getState().tracing).toBeUndefined();
  });

  describe("commands", () => {
    it("runs one the backend finds, and keeps it out of the lesson", async () => {
      await t.begin();
      const run = vi.fn(() => ({ audio: ["/say"] }));
      t.session.listen("session", run);
      t.api.addTurn.mockResolvedValueOnce({ commands: [{ do: "time_left" }] });
      say("how much time");
      await t.phase("speaking");
      expect(run).toHaveBeenCalledWith({ do: "time_left" });
      expect(t.player.play).toHaveBeenLastCalledWith(["/say"]);
      expect(t.session.getState().turns).toHaveLength(1);
    });

    it("gives a sheet everything said, until it closes", async () => {
      await t.begin();
      const run = vi.fn(() => ({}));
      const close = t.session.listen("trace", run);
      t.api.readCommands.mockResolvedValueOnce({
        commands: [{ do: "next_step" }],
      });
      say("next");
      await vi.waitFor(() => expect(run).toHaveBeenCalledTimes(1));
      expect(t.api.readCommands).toHaveBeenCalledWith("next", "trace");
      expect(t.session.getState().phase).toBe("ready");
      say("mumble");
      await vi.waitFor(() =>
        expect(t.session.getState().notice).toBe("not_understood"),
      );
      expect(t.api.addTurn).not.toHaveBeenCalled();
      close();
      say("two loops");
      await vi.waitFor(() => expect(t.api.addTurn).toHaveBeenCalled());
    });

    it("lets a command start the next thing", async () => {
      await t.begin();
      t.session.listen("code", (command) => {
        if (command.do !== "check_code") return;
        void t.session.sendCode("x = 1");
        return {};
      });
      t.api.readCommands.mockResolvedValueOnce({
        commands: [{ do: "check_code" }],
      });
      say("check my code");
      await vi.waitFor(() =>
        expect(t.api.addTurn).toHaveBeenCalledWith("s1", {
          text: "Please check my code.",
          code: "x = 1",
        }),
      );
      await t.phase("speaking");
    });

    it("repeats, changes pace, helps and mutes by itself", async () => {
      await t.begin();
      const command = async (name: "repeat" | "slower" | "help" | "mute") => {
        t.api.addTurn.mockResolvedValueOnce({ commands: [{ do: name }] });
        say(name);
        await vi.waitFor(() =>
          expect(t.session.getState().phase).not.toBe("thinking"),
        );
      };
      const played = () => t.player.play.mock.lastCall as unknown;
      await command("repeat");
      await vi.waitFor(() => expect(t.player.play).toHaveBeenCalledTimes(2));
      expect(played()).toEqual([["/a"]]);
      t.player.stop();
      await t.phase("ready");
      await command("slower");
      expect(t.player.changeRate).toHaveBeenCalledWith("slower");
      t.player.stop();
      await t.phase("ready");
      await command("help");
      expect(t.session.getState().helpOpen).toBe(true);
      await vi.waitFor(() =>
        expect(played()).toEqual([
          ["/api/say/phrase/help_session?language=ta-IN"],
        ]),
      );
      t.player.stop();
      await t.phase("ready");
      await command("mute");
      expect(t.session.getState().muted).toBe(true);
      expect(t.session.handsFree).toBe(false);
    });

    it("follows the tutor's language when the learner asks for one", async () => {
      await t.begin();
      t.api.addTurn.mockResolvedValueOnce({
        learner: { ...tutor("speak Hindi"), role: "learner", index: 1 },
        tutor: { ...tutor("ठीक है"), language: "hi-IN", index: 2 },
        ended: false,
      });
      say("speak Hindi");
      await t.phase("speaking");
      expect(t.session.getState().heardLanguage).toBe("hi-IN");
      expect(t.session.spokenLanguage).toBe("hi-IN");
    });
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
