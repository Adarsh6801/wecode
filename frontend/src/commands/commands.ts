import type { LanguageCode } from "@/lib/languages";
import type { Difficulty } from "@/lib/problems";

/** Where the learner is, which decides what they can say. */
export type Screen =
  | "language"
  | "home"
  | "problem"
  | "session"
  | "code"
  | "trace"
  | "end"
  | "choice"
  | "summary";

/** What Sarvam 105B made of the learner's words. */
export type Command =
  | {
      do:
        | "go_home"
        | "go_back"
        | "help"
        | "repeat"
        | "slower"
        | "faster"
        | "mute"
        | "close"
        | "read_languages"
        | "continue"
        | "practise_weak"
        | "daily_problem"
        | "read_progress"
        | "start"
        | "practice_mode"
        | "interview_mode"
        | "read_problem"
        | "show_code"
        | "check_code"
        | "trace"
        | "time_left"
        | "end_session"
        | "next_step"
        | "previous_step"
        | "restart"
        | "yes"
        | "no"
        | "first"
        | "second"
        | "read_score"
        | "practise_again"
        | "next_problem"
        | "read_conversation";
    }
  | { do: "set_language"; language: LanguageCode }
  | { do: "open_week"; week: number }
  /** Two problems when it isn't clear which one they meant. */
  | { do: "open_problem" | "start_problem"; problems: string[] }
  | { do: "search"; query: string }
  /** Without a difficulty, all of them. */
  | { do: "filter"; difficulty?: Difficulty };

/** What the app does about a command. */
export interface Reply {
  /** Shown in the voice bar. */
  did?: string;
  /** Paths to say aloud, in order. */
  audio?: string[];
}

export type RunCommand = (command: Command) => Reply | void;

/** Something that listens to the learner and can speak. */
export interface Voice {
  /** Sends commands to a screen until the returned function is called. */
  listen(screen: Screen, run: RunCommand): () => void;
  play(audio: string[]): Promise<void>;
  stopPlaying(): void;
  readonly handsFree: boolean;
  subscribe(subscriber: () => void): () => void;
  getState(): { phase: string; caption: string; notice?: string };
}

/**
 * Sends commands to whatever is in front. A sheet over a screen takes them
 * until it closes, so "next" can't move something the learner can't see.
 */
export class CommandRouter {
  private readonly layers: { screen: Screen; run: RunCommand }[] = [];

  listen(screen: Screen, run: RunCommand): () => void {
    const layer = { screen, run };
    this.layers.push(layer);
    return () => {
      const index = this.layers.indexOf(layer);
      if (index >= 0) this.layers.splice(index, 1);
    };
  }

  get screen(): Screen | undefined {
    return this.layers.at(-1)?.screen;
  }

  run(command: Command): Reply | void {
    return this.layers.at(-1)?.run(command);
  }
}

/** What to say on each screen. The first three are suggested after a miss. */
export const HELP: Record<
  Screen,
  { title: string; commands: { say: string; does: string }[] }
> = {
  language: {
    title: "Language",
    commands: [
      { say: "Malayalam", does: "Pick a language" },
      { say: "Continue", does: "Go to the problems" },
      { say: "Read the languages", does: "Hear all eleven" },
    ],
  },
  home: {
    title: "Home",
    commands: [
      { say: "Week 6 open", does: "Open a week" },
      { say: "Two Sum start", does: "Start a problem straight away" },
      { say: "Read my progress", does: "Hear your streak and solved count" },
      { say: "Open Coin Change", does: "Go to a problem" },
      { say: "Search graphs", does: "Find problems on a topic" },
      { say: "Continue", does: "Pick up where you left off" },
      { say: "Today’s problem", does: "Open the problem of the day" },
      {
        say: "Practise my weak ones",
        does: "Go back to where you scored low",
      },
      { say: "Mock interview", does: "Set up a 15-minute interview" },
      { say: "Only medium ones", does: "Filter by difficulty" },
    ],
  },
  problem: {
    title: "Problem",
    commands: [
      { say: "Read the problem", does: "Hear it in your language" },
      { say: "Start", does: "Begin the session" },
      { say: "Interview mode", does: "15 minutes, no hints" },
      { say: "Practice mode", does: "Hints when you are stuck" },
      { say: "Go back", does: "All problems" },
    ],
  },
  session: {
    title: "In a session",
    commands: [
      { say: "Show code", does: "Type or photograph your code" },
      { say: "Repeat that", does: "Hear the tutor again" },
      { say: "End session", does: "Asks you to confirm" },
      { say: "Give me a hint", does: "Ask the tutor for help" },
      { say: "nums 3, 2, 4", does: "Show an array" },
      { say: "Move i to index 2", does: "Move a pointer" },
      { say: "Trace my code", does: "Watch your last code run" },
      { say: "How much time is left", does: "In an interview" },
    ],
  },
  code: {
    title: "Your code",
    commands: [
      { say: "Check my code", does: "Send it to the tutor" },
      { say: "Close", does: "Go back to talking" },
    ],
  },
  trace: {
    title: "Trace it with me",
    commands: [
      { say: "Next", does: "Next step" },
      { say: "Back", does: "Step before" },
      { say: "Start again", does: "First step" },
      { say: "Repeat that", does: "Hear this step again" },
      { say: "Close", does: "Go back to talking" },
    ],
  },
  end: {
    title: "End the session?",
    commands: [
      { say: "Yes", does: "Finish and hear a summary" },
      { say: "No", does: "Keep going" },
    ],
  },
  choice: {
    title: "Which problem?",
    commands: [
      { say: "One", does: "The first problem" },
      { say: "Two", does: "The second problem" },
      { say: "No", does: "Neither" },
    ],
  },
  summary: {
    title: "Your score",
    commands: [
      { say: "Read my score", does: "Hear each part" },
      { say: "Next problem", does: "Go on to the next one" },
      { say: "Practise again", does: "Do this problem again" },
      { say: "Read the conversation", does: "Look back at what was said" },
      { say: "Go home", does: "All problems" },
    ],
  },
};

export const ANYWHERE =
  "Anywhere: “help”, “repeat that”, “speak slower”, “speak faster”, “mute”. Outside a session: “go home”, “change the language to Malayalam”.";
