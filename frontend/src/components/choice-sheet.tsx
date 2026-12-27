"use client";

import { useEffect, useRef } from "react";
import type { Reply, Voice } from "@/commands/commands";
import { useCommands } from "@/commands/use-commands";
import type { Problem } from "@/lib/problems";
import { VoiceLine } from "./voice-line";

/** Asks which problem they meant when two fit. */
export function ChoiceSheet({
  voice,
  problems,
  onChoose,
  onClose,
}: {
  voice: Voice;
  problems: Problem[];
  onChoose(problem: Problem): Reply;
  onClose(): void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => dialog.current?.showModal(), []);
  useCommands(voice, "choice", (command) => {
    if (command.do === "first") return onChoose(problems[0]);
    if (command.do === "second") return onChoose(problems[1]);
    if (command.do !== "no") return;
    onClose();
    return {};
  });

  return (
    <dialog
      ref={dialog}
      aria-labelledby="choice-title"
      onClose={onClose}
      className="sheet"
    >
      <h2 id="choice-title" className="mb-3 font-display text-lg font-bold">
        Which one do you mean?
      </h2>
      <div className="flex flex-col gap-2.5">
        {problems.map((problem, index) => (
          <button
            key={problem.slug}
            type="button"
            onClick={() => {
              const { audio } = onChoose(problem);
              if (audio) void voice.play(audio);
            }}
            className="flex min-h-13 items-center gap-3 rounded-2xl border border-line px-4 text-left font-semibold"
          >
            <span className="text-amber-soft">{index + 1}</span>
            {problem.title}
          </button>
        ))}
        <button
          type="button"
          onClick={() => dialog.current?.close()}
          className="min-h-11 text-soft"
        >
          Neither
        </button>
      </div>
      <VoiceLine voice={voice} screen="choice" />
    </dialog>
  );
}
