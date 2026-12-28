"use client";

import { useSyncExternalStore } from "react";
import type { Commander, CommanderState } from "@/commands/commander";
import { HELP } from "@/commands/commands";
import { LIMITS } from "@/lib/api";
import { HelpSheet } from "./help-sheet";
import { MicIcon, StopIcon } from "./icons";

const NOTICES: Record<NonNullable<CommanderState["notice"]>, string> = {
  mic_blocked:
    "The microphone is blocked. Allow it in your browser settings, or use the buttons.",
  not_understood: "I didn’t get that. Try one of these:",
  ...LIMITS,
  failed: "That didn’t work. Check your connection and say it again.",
};

/** Voice control for every screen outside a session. */
export function VoiceBar({ commander }: { commander: Commander }) {
  const state = useSyncExternalStore(
    commander.subscribe,
    commander.getState,
    commander.getState,
  );
  const { on, phase, notice, helpOpen, screen } = state;
  const speaking = phase === "speaking";
  const commands = screen ? HELP[screen].commands : [];

  return (
    <div className="shrink-0 border-t border-line bg-ink px-3 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-white">
      {notice === "not_understood" && (
        <div className="mb-2 flex gap-1.5 overflow-x-auto pb-0.5">
          {commands.slice(0, 3).map((command) => (
            <button
              key={command.say}
              type="button"
              onClick={() => void commander.heard(command.say)}
              className="min-h-11 shrink-0 rounded-full border border-line bg-panel px-3.5 text-[13px]"
            >
              {command.say}
            </button>
          ))}
        </div>
      )}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => {
            if (speaking) commander.stopPlaying();
            else if (on) commander.turnOff();
            else void commander.turnOn();
          }}
          aria-label={
            speaking
              ? "Stop speaking"
              : on
                ? "Stop listening for commands"
                : "Control the app by voice"
          }
          className={`grid size-12 shrink-0 place-items-center rounded-full ${on || speaking ? "bg-amber text-ink" : "border border-line bg-panel text-amber-soft"}`}
        >
          {speaking ? (
            <StopIcon className="size-5" />
          ) : (
            <MicIcon className="size-5.5" />
          )}
        </button>
        <p role="status" className="min-w-0 grow text-[13px] leading-snug">
          <Status state={state} example={commands[0]?.say} />
        </p>
        {on && phase !== "speaking" && <Bars phase={phase} />}
        <button
          type="button"
          onClick={() => commander.setHelpOpen(true)}
          aria-label="What you can say"
          className="grid size-11 shrink-0 place-items-center rounded-full text-lg text-soft"
        >
          ?
        </button>
      </div>
      {helpOpen && screen && (
        <HelpSheet
          screen={screen}
          onSay={(words) => void commander.heard(words)}
          onClose={() => commander.setHelpOpen(false)}
        />
      )}
    </div>
  );
}

function Status({
  state: { on, phase, caption, did, notice },
  example,
}: {
  state: CommanderState;
  example?: string;
}) {
  if (phase === "starting") return "Getting ready…";
  if (phase === "hearing") return caption || "Listening…";
  if (phase === "thinking") {
    return caption ? <>Heard: {caption}</> : "Listening…";
  }
  if (notice) return <span className="text-amber-soft">{NOTICES[notice]}</span>;
  if (did) return <span className="text-[#5eead4]">✓ {did}</span>;
  if (on) return <>Listening. Say “{example}” or “help”.</>;
  return (
    <>
      <span className="block font-semibold">Run the app by voice</span>
      <span className="block text-xs text-soft">
        Tap, then say “{example}”.
      </span>
    </>
  );
}

function Bars({ phase }: { phase: CommanderState["phase"] }) {
  const moving = phase === "hearing" || phase === "thinking";
  return (
    <span aria-hidden="true" className="flex h-5 items-center gap-0.5">
      {[10, 18, 13, 20, 9].map((height, index) => (
        <span
          key={index}
          className={`w-1 rounded-sm bg-amber ${moving ? "animate-wave" : ""}`}
          style={{
            height: moving ? height : 4,
            animationDelay: `${-index * 0.17}s`,
            animationDuration: phase === "thinking" ? "2.4s" : undefined,
          }}
        />
      ))}
    </span>
  );
}
