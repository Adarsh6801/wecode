"use client";

import { useCallback, useEffect, useState } from "react";
import { Commander } from "@/commands/commander";
import type { Command, Reply } from "@/commands/commands";
import { say } from "@/commands/say";
import { api } from "@/lib/api";
import { DEMO_PROBLEM, demoLanguage } from "@/lib/demo";
import { languageName } from "@/lib/languages";
import {
  nextProblem,
  type LearnerProgress,
  type Mode,
  type Problem,
} from "@/lib/problems";
import {
  storedLanguage,
  storeLanguage,
  useStoredLanguage,
} from "@/lib/stored-language";
import { storedInterrupt } from "@/lib/stored-interrupt";
import { SocketCaptions } from "@/voice/captions";
import { BrowserMicrophone, lend } from "@/voice/microphone";
import { AudioPlayer } from "@/voice/player";
import { VoiceSession } from "@/voice/voice-session";
import { ChoiceSheet } from "./choice-sheet";
import { HomeScreen } from "./home-screen";
import { LanguageScreen } from "./language-screen";
import { ProblemScreen } from "./problem-screen";
import { SessionScreen } from "./session-screen";
import { VoiceBar } from "./voice-bar";

/** One microphone and one player, which stay allowed after the first tap. */
function createVoice() {
  const microphone = new BrowserMicrophone();
  const player = new AudioPlayer();
  const commander = new Commander({
    api,
    microphone,
    player,
    createCaptions: (handlers) =>
      new SocketCaptions(() => {
        const language = storedLanguage();
        return `/api/listen${language ? `?language=${language}` : ""}`;
      }, handlers),
    language: () => storedLanguage() ?? "en-IN",
  });
  return { microphone, player, commander };
}

/** All screens share a page, so one tap opens the mic and sound for all. */
export function App() {
  const language = useStoredLanguage();
  const [{ microphone, player, commander }] = useState(createVoice);
  const [choosing, setChoosing] = useState(false);
  const [opened, setOpened] = useState<{ problem: Problem; mode: Mode }>();
  const [session, setSession] = useState<VoiceSession>();
  const [unclear, setUnclear] = useState<{
    problems: Problem[];
    start: boolean;
  }>();
  const { problems, failed, load } = useProblems();
  const progress = useProgress(session);
  const problem = opened?.problem;
  const demoProblem = problems?.find(({ slug }) => slug === DEMO_PROBLEM);
  const next =
    problem && problems && nextProblem(problems, progress, problem.slug);

  useEffect(() => () => session?.end(), [session]);
  useEffect(() => {
    // Commands meant for another app or tab must not land here.
    const hide = () => {
      if (document.hidden && commander.getState().on) commander.turnOff();
    };
    document.addEventListener("visibilitychange", hide);
    return () => document.removeEventListener("visibilitychange", hide);
  }, [commander]);

  useEffect(() => {
    // The host puts an idle server to sleep after 15 minutes, which must not
    // happen to someone who is thinking or reading.
    const awake = setInterval(() => {
      if (!document.hidden) api.health().catch(() => undefined);
    }, 10 * 60_000);
    return () => clearInterval(awake);
  }, []);

  function open(chosen: Problem, mode: Mode = "practice"): Reply {
    // Ended here and not when React gets to it, so it can't cut off what the
    // next screen says.
    session?.end();
    setSession(undefined);
    setUnclear(undefined);
    setOpened({ problem: chosen, mode });
    if (!language) return {};
    return {
      did: `Opened ${chosen.title}`,
      audio: [
        say.title(chosen.slug, language),
        say.phrase("problem_opened", language),
      ],
    };
  }

  function start(chosen: Problem, mode: Mode, demo = false): Reply {
    if (!language) return {};
    session?.end();
    commander.handOver();
    const started = new VoiceSession(
      {
        api,
        microphone: lend(microphone),
        player,
        createCaptions: (id, handlers) =>
          new SocketCaptions(() => `/api/sessions/${id}/listen`, handlers),
      },
      {
        problemSlug: chosen.slug,
        mode,
        language: demo ? demoLanguage(language) : language,
        demo,
        canInterrupt: storedInterrupt(),
      },
    );
    void started.start();
    setUnclear(undefined);
    setOpened({ problem: chosen, mode });
    setSession(started);
    return {};
  }

  /** A session is over, so its microphone goes back to the commands. */
  function takeBack(from: VoiceSession) {
    if (from.handsFree) void commander.turnOn();
    else void microphone.close();
  }

  function leave() {
    if (!session) return;
    const over = session.getState().phase === "ended";
    session.end();
    setSession(undefined);
    if (!over) takeBack(session);
  }

  function goHome() {
    leave();
    setOpened(undefined);
  }

  /** Commands that go somewhere, which work the same on every screen. */
  function navigate(command: Command): Reply | void {
    switch (command.do) {
      case "go_home":
        goHome();
        return { did: "Home" };
      case "set_language":
        storeLanguage(command.language);
        return {
          did: `Speaking ${languageName(command.language)}`,
          audio: [say.phrase("language_changed", command.language)],
        };
      case "open_problem":
      case "start_problem": {
        const start = command.do === "start_problem";
        const found = command.problems.flatMap(
          (slug) => problems?.find((each) => each.slug === slug) ?? [],
        );
        if (found.length === 0 || !language) return;
        if (found.length === 1) return go(found[0], start);
        setUnclear({ problems: found, start });
        return {
          audio: [
            ...found.map(({ slug }) => say.title(slug, language)),
            say.phrase("which_one", language),
          ],
        };
      }
    }
  }

  const go = (chosen: Problem, now: boolean) =>
    now ? start(chosen, "practice") : open(chosen);

  return (
    <main className="mx-auto flex h-dvh max-w-md flex-col overflow-hidden bg-ink sm:my-6 sm:h-[calc(100dvh-3rem)] sm:rounded-3xl sm:border sm:border-line sm:shadow-2xl">
      {!language || choosing ? (
        <LanguageScreen
          voice={commander}
          initial={language}
          onContinue={(chosen) => {
            storeLanguage(chosen);
            setChoosing(false);
          }}
        />
      ) : !problem ? (
        <HomeScreen
          voice={commander}
          language={language}
          problems={problems}
          progress={progress}
          failed={failed}
          onRetry={load}
          onChangeLanguage={() => setChoosing(true)}
          onOpen={open}
          onDemo={demoProblem && (() => start(demoProblem, "practice", true))}
          onCommand={navigate}
        />
      ) : !session ? (
        <ProblemScreen
          key={problem.slug}
          voice={commander}
          problem={problem}
          language={language}
          initialMode={opened.mode}
          onBack={() => setOpened(undefined)}
          onStart={(mode) => start(problem, mode)}
          onCommand={navigate}
        />
      ) : (
        <SessionScreen
          key={session.id}
          session={session}
          commander={commander}
          problem={problem}
          next={next}
          onEnded={() => takeBack(session)}
          onLeave={leave}
          onAgain={() => start(problem, session.mode)}
          onNext={() => (next ? open(next) : undefined)}
          onHome={goHome}
          onCommand={navigate}
        />
      )}
      {!session && <VoiceBar commander={commander} />}
      {unclear && (
        <ChoiceSheet
          voice={commander}
          problems={unclear.problems}
          onChoose={(chosen) => go(chosen, unclear.start)}
          onClose={() => setUnclear(undefined)}
        />
      )}
    </main>
  );
}

/** Loaded again after each session, which may have changed it. */
function useProgress(session?: VoiceSession) {
  const [progress, setProgress] = useState<LearnerProgress>();
  useEffect(() => {
    if (session) return;
    // Home works without it, so a failure just leaves the numbers out.
    api.progress().then(setProgress, () => undefined);
  }, [session]);
  return progress;
}

function useProblems() {
  const [problems, setProblems] = useState<Problem[]>();
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    // Tried twice, since waking the server can outlast the first request.
    api
      .problems()
      .catch(api.problems)
      .then(
        (loaded) => {
          setProblems(loaded.problems);
          setFailed(false);
        },
        () => setFailed(true),
      );
  }, []);
  useEffect(load, [load]);

  return { problems, failed, load };
}
