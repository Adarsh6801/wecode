"use client";

import { useEffect, useState } from "react";
import type { LanguageCode } from "@/lib/languages";
import { SocketCaptions } from "@/voice/captions";
import { BrowserMicrophone } from "@/voice/microphone";
import { AudioPlayer } from "@/voice/player";
import { VoiceSession } from "@/voice/voice-session";
import { api } from "@/lib/api";
import { LanguageScreen } from "./language-screen";
import { SessionScreen } from "./session-screen";

/** Both screens share a page, so the tap on Start can open the mic and sound. */
export function App() {
  const [session, setSession] = useState<VoiceSession>();

  useEffect(() => () => session?.end(), [session]);

  function start(language: LanguageCode) {
    const next = new VoiceSession(
      {
        api,
        microphone: new BrowserMicrophone(),
        player: new AudioPlayer(),
        createCaptions: (id, handlers) => new SocketCaptions(id, handlers),
      },
      language,
    );
    void next.start();
    setSession(next);
  }

  return (
    <main className="mx-auto flex h-dvh max-w-md flex-col">
      {session ? (
        <SessionScreen
          session={session}
          onLeave={() => setSession(undefined)}
        />
      ) : (
        <LanguageScreen onStart={start} />
      )}
    </main>
  );
}
