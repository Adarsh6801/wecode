"use client";

import { useEffect, useRef } from "react";
import { ANYWHERE, HELP, type Screen } from "@/commands/commands";

/** Everything the learner can say here. Each one also works as a button. */
export function HelpSheet({
  screen,
  onSay,
  onClose,
}: {
  screen: Screen;
  onSay(words: string): void;
  onClose(): void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => dialog.current?.showModal(), []);
  const { title, commands } = HELP[screen];

  return (
    <dialog
      ref={dialog}
      aria-labelledby="help-title"
      onClose={onClose}
      className="sheet"
    >
      <div className="flex items-center">
        <h2 id="help-title" className="grow font-display text-lg font-bold">
          What you can say
          <span className="block font-sans text-xs font-normal text-muted">
            {title} · in any of the 11 languages
          </span>
        </h2>
        <button
          type="button"
          onClick={() => dialog.current?.close()}
          className="min-h-11 px-2 text-sm text-soft"
        >
          Close
        </button>
      </div>
      <ul className="mt-2">
        {commands.map(({ say, does }) => (
          <li key={say} className="border-t border-line">
            <button
              type="button"
              onClick={() => {
                dialog.current?.close();
                onSay(say);
              }}
              className="flex min-h-12 w-full items-center gap-3 py-2 text-left"
            >
              <span className="grow text-sm font-semibold">“{say}”</span>
              <span className="max-w-[55%] text-right text-xs text-soft">
                {does}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <p className="border-t border-line pt-3 text-xs leading-normal text-muted">
        {ANYWHERE}
      </p>
    </dialog>
  );
}
