import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api";
import type { CaptionHandlers } from "@/voice/captions";
import type { ListenMode } from "@/voice/microphone";
import type { UtteranceHandlers } from "@/voice/utterance-gate";
import { Commander } from "./commander";
import { CommandRouter, type Command } from "./commands";

function setup() {
  let mic!: UtteranceHandlers;
  let captionHandlers!: CaptionHandlers;
  let finishPlaying: () => void = () => undefined;
  const captions = {
    start: vi.fn(),
    audio: vi.fn(),
    stop: vi.fn(),
    cancel: vi.fn(),
    close: vi.fn(),
  };
  const microphone = {
    mode: "hold" as ListenMode,
    open: vi.fn(async (handlers: UtteranceHandlers) => void (mic = handlers)),
    resume: vi.fn(async () => undefined),
    pause: vi.fn(async () => undefined),
    press: vi.fn(),
    release: vi.fn(),
    close: vi.fn(async () => undefined),
  };
  const player = {
    unlock: vi.fn(),
    play: vi.fn(
      () => new Promise<void>((resolve) => (finishPlaying = resolve)),
    ),
    stop: vi.fn(() => finishPlaying()),
    changeRate: vi.fn(),
    finished: 0,
  };
  const readCommands = vi.fn(async (): Promise<{ commands: Command[] }> => ({
    commands: [],
  }));
  const commander = new Commander({
    api: { readCommands },
    microphone,
    player,
    createCaptions: (handlers) => {
      captionHandlers = handlers;
      return captions;
    },
    language: () => "ta-IN",
  });
  return {
    commander,
    captions,
    microphone,
    player,
    readCommands,
    phase: (expected: string) =>
      vi.waitFor(() => expect(commander.getState().phase).toBe(expected)),
    /** Speaks, with the given commands found in it. */
    say(text: string, ...commands: Command[]) {
      readCommands.mockResolvedValueOnce({ commands });
      mic.onStart();
      mic.onEnd();
      captionHandlers.onFinal(text);
    },
    hear: () => mic.onStart(),
  };
}

describe("Commander", () => {
  let t: ReturnType<typeof setup>;
  beforeEach(() => (t = setup()));

  it("listens, does what was asked, says so, and listens again", async () => {
    const run = vi.fn(() => ({ did: "Opened Week 6", audio: ["/week"] }));
    t.commander.listen("home", run);
    await t.commander.turnOn();
    expect(t.microphone.mode).toBe("conversation");
    t.say("week 6 open", { do: "open_week", week: 6 });
    await t.phase("speaking");
    expect(t.readCommands).toHaveBeenCalledWith("week 6 open", "home");
    expect(run).toHaveBeenCalledWith({ do: "open_week", week: 6 });
    expect(t.player.play).toHaveBeenCalledWith(["/week"]);
    t.microphone.resume.mockClear();
    t.commander.stopPlaying();
    await t.phase("idle");
    expect(t.microphone.resume).toHaveBeenCalled();
    expect(t.commander.getState().did).toBe("Opened Week 6");
  });

  it("does several commands in order", async () => {
    const done: string[] = [];
    t.commander.listen("home", (command) => {
      done.push(command.do);
      return {};
    });
    await t.commander.turnOn();
    t.say(
      "week 1 open, Two Sum start",
      { do: "open_week", week: 1 },
      { do: "start_problem", problems: ["two-sum"] },
    );
    await vi.waitFor(() =>
      expect(done).toEqual(["open_week", "start_problem"]),
    );
  });

  it("says it once when it doesn't understand, then shows the help", async () => {
    t.commander.listen("home", () => undefined);
    await t.commander.turnOn();
    t.say("mumble");
    await t.phase("speaking");
    expect(t.commander.getState()).toMatchObject({
      notice: "not_understood",
      helpOpen: false,
    });
    t.commander.stopPlaying();
    await t.phase("idle");
    expect(t.commander.getState().notice).toBe("not_understood");
    t.say("mumble");
    await vi.waitFor(() => expect(t.commander.getState().helpOpen).toBe(true));
    expect(t.player.play).toHaveBeenCalledTimes(1);
  });

  it("works from a tapped suggestion without the microphone", async () => {
    const run = vi.fn(() => ({ did: "Done" }));
    t.commander.listen("home", run);
    t.readCommands.mockResolvedValueOnce({ commands: [{ do: "continue" }] });
    await t.commander.heard("Continue");
    expect(run).toHaveBeenCalled();
    expect(t.microphone.resume).not.toHaveBeenCalled();
  });

  it("hands the microphone to a session without turning it off", async () => {
    t.commander.listen("home", () => {
      t.commander.handOver();
      return {};
    });
    await t.commander.turnOn();
    t.microphone.resume.mockClear();
    t.say("start", { do: "start" });
    await vi.waitFor(() => expect(t.commander.getState().on).toBe(false));
    expect(t.captions.close).toHaveBeenCalled();
    expect(t.microphone.close).not.toHaveBeenCalled();
    expect(t.microphone.resume).not.toHaveBeenCalled();
    // Whatever the microphone hears now is for the session.
    t.hear();
    expect(t.commander.getState().phase).toBe("idle");
  });

  it("mutes, and says so when the microphone is blocked", async () => {
    t.commander.listen("home", () => undefined);
    await t.commander.turnOn();
    t.say("mute", { do: "mute" });
    await vi.waitFor(() => expect(t.microphone.close).toHaveBeenCalled());
    expect(t.commander.getState().on).toBe(false);
    t.microphone.open.mockRejectedValueOnce(new Error("denied"));
    await t.commander.turnOn();
    expect(t.commander.getState()).toMatchObject({
      on: false,
      notice: "mic_blocked",
    });
  });

  it("stays off when turned off while it was starting", async () => {
    const starting = t.commander.turnOn();
    t.commander.turnOff();
    await starting;
    expect(t.commander.getState().on).toBe(false);
    expect(t.microphone.resume).not.toHaveBeenCalled();
  });

  it("carries on after the backend fails", async () => {
    t.commander.listen("home", () => undefined);
    await t.commander.turnOn();
    t.readCommands.mockRejectedValueOnce(new Error("down"));
    await t.commander.heard("anything");
    expect(t.commander.getState()).toMatchObject({
      phase: "idle",
      notice: "failed",
    });
    t.readCommands.mockRejectedValueOnce(new ApiError("visitor_limit"));
    await t.commander.heard("anything");
    expect(t.commander.getState().notice).toBe("visitor_limit");
  });
});

describe("CommandRouter", () => {
  it("sends commands to the layer in front", () => {
    const router = new CommandRouter();
    const under = vi.fn();
    const over = vi.fn();
    router.listen("session", under);
    const close = router.listen("trace", over);
    router.run({ do: "next_step" });
    expect(router.screen).toBe("trace");
    close();
    close();
    router.run({ do: "show_code" });
    expect(over).toHaveBeenCalledTimes(1);
    expect(under).toHaveBeenCalledTimes(1);
  });
});
