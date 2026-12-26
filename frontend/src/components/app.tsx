"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { Mode, Problem } from "@/lib/problems";
import { storeLanguage, useStoredLanguage } from "@/lib/stored-language";
import { SocketCaptions } from "@/voice/captions";
import { BrowserMicrophone } from "@/voice/microphone";
import { AudioPlayer } from "@/voice/player";
import { VoiceSession } from "@/voice/voice-session";
import { HomeScreen } from "./home-screen";
import { LanguageScreen } from "./language-screen";
import { ProblemScreen } from "./problem-screen";
import { SessionScreen } from "./session-screen";

/** All screens share a page, so the tap on Start can open the mic and sound. */
export function App() {
  const language = useStoredLanguage();
  const [choosing, setChoosing] = useState(false);
  const [problem, setProblem] = useState<Problem>();
  const [session, setSession] = useState<VoiceSession>();
  const { problems, failed, load } = useProblems();

  useEffect(() => () => session?.end(), [session]);

  function start(chosen: Problem, mode: Mode) {
    if (!language) return;
    const next = new VoiceSession(
      {
        api,
        microphone: new BrowserMicrophone(),
        player: new AudioPlayer(),
        createCaptions: (id, handlers) => new SocketCaptions(id, handlers),
      },
      { problemSlug: chosen.slug, mode, language },
    );
    void next.start();
    setSession(next);
  }

  return (
    <main className="mx-auto flex h-dvh max-w-md flex-col">
      {!language || choosing ? (
        <LanguageScreen
          initial={language}
          onContinue={(chosen) => {
            storeLanguage(chosen);
            setChoosing(false);
          }}
        />
      ) : !problem ? (
        <HomeScreen
          language={language}
          problems={problems}
          failed={failed}
          onRetry={load}
          onChangeLanguage={() => setChoosing(true)}
          onOpen={setProblem}
        />
      ) : !session ? (
        <ProblemScreen
          problem={problem}
          language={language}
          onBack={() => setProblem(undefined)}
          onStart={(mode) => start(problem, mode)}
        />
      ) : (
        <SessionScreen
          key={session.id}
          session={session}
          problem={problem}
          onLeave={() => setSession(undefined)}
          onAgain={() => start(problem, session.mode)}
          onAnother={() => {
            setSession(undefined);
            setProblem(undefined);
          }}
        />
      )}
    </main>
  );
}

function useProblems() {
  const [problems, setProblems] = useState<Problem[]>();
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    api.problems().then(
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
