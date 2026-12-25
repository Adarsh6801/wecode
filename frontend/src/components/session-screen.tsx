"use client";

import { useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import type { Turn } from "@/lib/api";
import { languageName } from "@/lib/languages";
import type { Notice, VoiceSession } from "@/voice/voice-session";
import { BackIcon, ReplayIcon } from "./icons";
import { VoiceControls } from "./voice-controls";

const NOTICES: Record<Notice, string> = {
  not_heard: "I didn’t catch that. Try again.",
  mic_blocked:
    "The microphone is blocked. Allow it in your browser settings and start again, or type your answers.",
  captions_failed: "Something went wrong while listening. Say that again.",
  tutor_failed: "The tutor couldn’t answer. Say that again in a moment.",
  audio_failed: "Audio is unavailable. You can still read the reply.",
  out_of_credits: "The demo is paused: its Sarvam credits have run out.",
};

export function SessionScreen({
  session,
  onLeave,
}: {
  session: VoiceSession;
  onLeave(): void;
}) {
  const state = useSyncExternalStore(
    session.subscribe,
    session.getState,
    session.getState,
  );
  const { phase, turns, caption, notice } = state;
  const heard = languageName(state.heardLanguage) ?? "Another language";

  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [turns, caption, phase]);

  if (phase === "failed") {
    return (
      <div className="flex grow flex-col items-center justify-center gap-5 px-8 text-center">
        <p className="leading-normal text-soft">
          Pesu Code can’t reach its server. Check your connection and try again.
        </p>
        <button
          type="button"
          onClick={() => void session.start()}
          className="min-h-13 w-full rounded-2xl bg-amber font-bold text-ink"
        >
          Try again
        </button>
        <button type="button" onClick={onLeave} className="min-h-11 text-soft">
          Back to languages
        </button>
      </div>
    );
  }

  return (
    <>
      <header className="flex items-center gap-1 px-3 pt-5 pb-2">
        <button
          type="button"
          onClick={onLeave}
          aria-label="End and go back to languages"
          className="grid size-11 place-items-center"
        >
          <BackIcon className="size-5.5" />
        </button>
        <h1 className="grow font-semibold">Talk with your tutor</h1>
        <span className="mr-2 rounded-full bg-panel px-2.5 py-1 text-[11px] text-soft">
          Hearing: {heard}
        </span>
      </header>

      <div
        role="log"
        aria-label="Conversation"
        className="flex min-h-0 grow flex-col gap-3 overflow-y-auto px-4 py-3"
      >
        {turns.map((turn, index) => (
          <TurnBubble
            key={index}
            turn={turn}
            speaking={phase === "speaking" && index === turns.length - 1}
            onReplay={
              phase === "ready" ? () => void session.replay(turn) : undefined
            }
          />
        ))}
        {(phase === "hearing" || (phase === "thinking" && caption)) && (
          <Bubble
            side="right"
            className="border border-dashed border-amber"
            label={
              <span className="text-amber-soft">Live captions · {heard}</span>
            }
          >
            {caption}
            <span aria-hidden="true" className="text-amber">
              ▍
            </span>
          </Bubble>
        )}
        <div ref={end} />
      </div>

      <p
        role="status"
        className="min-h-5 px-6 text-center text-xs text-amber-soft"
      >
        {notice && NOTICES[notice]}
      </p>
      <VoiceControls session={session} state={state} />
    </>
  );
}

function TurnBubble({
  turn,
  speaking,
  onReplay,
}: {
  turn: Turn;
  speaking: boolean;
  onReplay?(): void;
}) {
  const language = languageName(turn.language);
  if (turn.role === "learner") {
    return (
      <Bubble
        side="right"
        className="bg-indigo"
        label={<span className="text-soft">You · {language}</span>}
      >
        {turn.text}
      </Bubble>
    );
  }
  return (
    <Bubble
      side="left"
      className={`bg-panel ${speaking ? "ring-2 ring-amber" : ""}`}
      label={
        <span className="flex items-center gap-2 text-muted">
          Tutor · {language}
          {onReplay && (
            <button
              type="button"
              onClick={onReplay}
              aria-label="Hear this again"
              className="-my-2 ml-auto grid size-8 place-items-center"
            >
              <ReplayIcon className="size-3.5" />
            </button>
          )}
        </span>
      }
    >
      {turn.text}
    </Bubble>
  );
}

function Bubble({
  side,
  label,
  className,
  children,
}: {
  side: "left" | "right";
  label: ReactNode;
  className: string;
  children: ReactNode;
}) {
  const shape =
    side === "right" ? "self-end rounded-br-sm" : "self-start rounded-bl-sm";
  return (
    <div
      className={`max-w-[84%] rounded-[18px] px-3.5 py-3 ${shape} ${className}`}
    >
      <div className="mb-1 text-[11px]">{label}</div>
      <div className="text-[15px] leading-normal break-words">{children}</div>
    </div>
  );
}
