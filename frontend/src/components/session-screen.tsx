"use client";

import { useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import type { Turn, Verdict } from "@/lib/api";
import { languageName } from "@/lib/languages";
import type { Notice, VoiceSession } from "@/voice/voice-session";
import { CodeSheet } from "./code-sheet";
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

/** Shown on the learner's answers. Anything else said gets no label. */
const VERDICTS: Partial<Record<Verdict, { label: string; className: string }>> =
  {
    on_track: { label: "On track", className: "bg-[#d7f5ec] text-[#115e59]" },
    partly: { label: "Partly there", className: "bg-[#fef0c7] text-[#92400e]" },
    off_track: {
      label: "Think again",
      className: "bg-[#fde2e2] text-[#991b1b]",
    },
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
        <h1 className="grow font-semibold">Your tutor</h1>
        <button
          type="button"
          disabled={phase !== "ready"}
          onClick={() => session.openCode()}
          className="mr-2 min-h-9 rounded-[10px] border border-line px-3 text-[13px] disabled:opacity-40"
        >
          Code
        </button>
      </header>
      <div className="flex gap-1.5 px-4 pb-1 text-[11px]">
        <span className="rounded-full bg-panel px-2.5 py-1 text-soft">
          Hearing: {heard}
        </span>
        <button
          type="button"
          aria-pressed={state.showEnglish}
          onClick={() => session.setShowEnglish(!state.showEnglish)}
          className="rounded-full bg-panel px-2.5 py-1 text-muted aria-pressed:text-amber-soft"
        >
          English subtitles {state.showEnglish ? "on" : "off"}
        </button>
      </div>

      <div
        role="log"
        aria-label="Conversation"
        className="flex min-h-0 grow flex-col gap-3 overflow-y-auto px-4 py-3"
      >
        {turns.map((turn, index) => (
          <TurnBubble
            key={index}
            turn={turn}
            showEnglish={state.showEnglish}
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
      {state.codeOpen && <CodeSheet session={session} />}
    </>
  );
}

function TurnBubble({
  turn,
  showEnglish,
  speaking,
  onReplay,
}: {
  turn: Turn;
  showEnglish: boolean;
  speaking: boolean;
  onReplay?(): void;
}) {
  const language = languageName(turn.language);
  const verdict = turn.verdict && VERDICTS[turn.verdict];
  const english = showEnglish && turn.english && (
    <div lang="en" className="mt-1.5 text-xs leading-snug text-soft">
      {turn.english}
    </div>
  );
  if (turn.role === "learner") {
    return (
      <Bubble
        side="right"
        className="bg-indigo"
        label={
          <span className="flex items-center gap-2 text-soft">
            You · {language}
            {verdict && (
              <span
                className={`ml-auto rounded-full px-2 py-0.5 font-semibold ${verdict.className}`}
              >
                {verdict.label}
              </span>
            )}
          </span>
        }
      >
        {turn.text}
        {turn.code && (
          <pre className="mt-2 overflow-x-auto rounded-lg bg-ink/50 p-2.5 font-mono text-xs">
            {turn.code}
          </pre>
        )}
        {english}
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
      {english}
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
