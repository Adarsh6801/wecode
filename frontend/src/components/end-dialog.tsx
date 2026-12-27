"use client";

import { useEffect, useRef } from "react";
import type { Voice } from "@/commands/commands";
import { useCommands } from "@/commands/use-commands";
import { VoiceLine } from "./voice-line";

/** Asks before a session is lost to a stray tap. */
export function EndDialog({
  voice,
  canFinish,
  onFinish,
  onLeave,
  onClose,
}: {
  voice: Voice;
  /** False while the tutor is busy and can't wrap up. */
  canFinish: boolean;
  onFinish(): void;
  onLeave(): void;
  onClose(): void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => dialog.current?.showModal(), []);
  useCommands(voice, "end", (command) => {
    if (command.do === "yes") onFinish();
    else if (command.do !== "no") return;
    dialog.current?.close();
    return {};
  });

  return (
    <dialog
      ref={dialog}
      aria-labelledby="end-title"
      onClose={onClose}
      className="sheet"
    >
      <h2 id="end-title" className="mb-4 font-display text-lg font-bold">
        End this session?
      </h2>
      <div className="flex flex-col gap-2.5">
        <button
          type="button"
          disabled={!canFinish}
          onClick={() => {
            dialog.current?.close();
            onFinish();
          }}
          className="min-h-13 rounded-2xl bg-amber font-bold text-ink disabled:opacity-40"
        >
          Finish and hear a summary
        </button>
        <button
          type="button"
          onClick={onLeave}
          className="min-h-13 rounded-2xl border border-line font-semibold"
        >
          Leave now
        </button>
        <button
          type="button"
          onClick={() => dialog.current?.close()}
          className="min-h-11 text-soft"
        >
          Keep going
        </button>
      </div>
      <VoiceLine voice={voice} screen="end" />
    </dialog>
  );
}
