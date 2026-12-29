"use client";

import { useState, type KeyboardEvent, type ReactNode } from "react";
import type { ListenMode } from "@/voice/microphone";
import type { VoiceSession, VoiceState } from "@/voice/voice-session";
import { MicIcon, MutedIcon, StopIcon } from "./icons";

const MODES: { mode: ListenMode; label: string }[] = [
  { mode: "conversation", label: "Conversation" },
  { mode: "hold", label: "Hold to talk" },
];

function statusText({
  phase,
  mode,
  muted,
  hasMic,
  listeningOver,
}: VoiceState): string {
  switch (phase) {
    case "connecting":
      return "Getting ready…";
    case "hearing":
      return mode === "hold" ? "Release to send" : "Listening…";
    case "thinking":
      return "Thinking…";
    case "speaking":
      return listeningOver
        ? "Talk or tap to stop the tutor"
        : "Tap to stop the tutor";
    default:
      if (!hasMic) return "Type your answer";
      if (mode === "hold") return "Hold the button and talk";
      return muted ? "Muted. Tap to listen again" : "Just talk. Tap to mute";
  }
}

export function VoiceControls({
  session,
  state,
}: {
  session: VoiceSession;
  state: VoiceState;
}) {
  const { phase, mode, muted, hasMic } = state;
  const status = statusText(state);

  let control: ReactNode;
  if (phase === "speaking") {
    control = (
      <RoundButton label={status} onClick={() => session.stopPlaying()}>
        <StopIcon className="size-7" />
      </RoundButton>
    );
  } else if (!hasMic) {
    control = (
      <TypedAnswer
        disabled={phase !== "ready"}
        onSend={(text) => void session.type(text)}
      />
    );
  } else if (mode === "hold") {
    control = <HoldButton session={session} state={state} label={status} />;
  } else {
    control = (
      <RoundButton
        label={status}
        disabled={phase === "connecting" || phase === "thinking"}
        dimmed={muted}
        onClick={() => session.setMuted(!muted)}
      >
        {muted ? (
          <MutedIcon className="size-7.5" />
        ) : (
          <MicIcon className="size-7.5" />
        )}
      </RoundButton>
    );
  }

  return (
    <footer className="flex flex-col items-center gap-2.5 border-t border-hairline px-5 pt-3 pb-6">
      <Waves phase={phase} />
      {control}
      <p aria-live="polite" className="text-xs text-muted">
        {status}
      </p>
      {hasMic && (
        <div
          role="group"
          aria-label="How to talk"
          className="grid w-full grid-cols-2 gap-1 rounded-[14px] bg-panel p-1"
        >
          {MODES.map((option) => (
            <button
              key={option.mode}
              type="button"
              aria-pressed={mode === option.mode}
              disabled={phase === "hearing"}
              onClick={() => session.setMode(option.mode)}
              className="min-h-10 rounded-[11px] text-[13px] text-soft aria-pressed:bg-white aria-pressed:font-semibold aria-pressed:text-ink"
            >
              {option.label}
            </button>
          ))}
        </div>
      )}
    </footer>
  );
}

const ROUND =
  "grid size-19 place-items-center rounded-full border-6 border-[#3a2a0a] bg-amber text-ink select-none disabled:opacity-40";

function RoundButton({
  label,
  dimmed = false,
  ...props
}: {
  label: string;
  dimmed?: boolean;
  disabled?: boolean;
  onClick(): void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      className={`${ROUND} ${dimmed ? "opacity-60 grayscale" : ""}`}
      {...props}
    />
  );
}

function HoldButton({
  session,
  state,
  label,
}: {
  session: VoiceSession;
  state: VoiceState;
  label: string;
}) {
  const isTalkKey = ({ key }: KeyboardEvent) => key === " " || key === "Enter";
  return (
    <button
      type="button"
      aria-label={label}
      disabled={state.phase === "connecting" || state.phase === "thinking"}
      className={`${ROUND} touch-none`}
      onPointerDown={(event) => {
        // Keeps the release event even when the finger slides off the button.
        event.currentTarget.setPointerCapture(event.pointerId);
        session.press();
      }}
      onPointerUp={() => session.release()}
      onPointerCancel={() => session.release()}
      onContextMenu={(event) => event.preventDefault()}
      onKeyDown={(event) => {
        if (!isTalkKey(event)) return;
        event.preventDefault();
        if (!event.repeat) session.press();
      }}
      onKeyUp={(event) => isTalkKey(event) && session.release()}
      onBlur={() => session.release()}
    >
      <MicIcon className="size-7.5" />
    </button>
  );
}

function TypedAnswer({
  disabled,
  onSend,
}: {
  disabled: boolean;
  onSend(text: string): void;
}) {
  const [text, setText] = useState("");
  return (
    <form
      className="flex w-full gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (!text.trim()) return;
        onSend(text);
        setText("");
      }}
    >
      <input
        aria-label="Your answer"
        value={text}
        maxLength={2000}
        onChange={(event) => setText(event.target.value)}
        className="min-h-12 min-w-0 grow rounded-2xl border border-line bg-panel px-4 text-base"
      />
      <button
        type="submit"
        disabled={disabled}
        className="rounded-2xl bg-amber px-5 font-bold text-ink disabled:opacity-40"
      >
        Send
      </button>
    </form>
  );
}

const BARS = Array.from({ length: 28 }, (_, index) => ({
  height: 8 + ((index * 7) % 17),
  delay: -((index * 137) % 1000) / 1000,
}));

/** Moves while the learner is heard, slowly while the tutor thinks. */
function Waves({ phase }: { phase: VoiceState["phase"] }) {
  const moving = phase === "hearing" || phase === "thinking";
  return (
    <div aria-hidden="true" className="flex h-7 items-center gap-[3px]">
      {BARS.map(({ height, delay }, index) => (
        <span
          key={index}
          className={`w-1 rounded-sm ${moving ? "animate-wave bg-amber" : "bg-line"}`}
          style={{
            height: moving ? height : 4,
            animationDelay: `${delay}s`,
            animationDuration: phase === "thinking" ? "2.4s" : undefined,
          }}
        />
      ))}
    </div>
  );
}
