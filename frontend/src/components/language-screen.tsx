"use client";

import { useState } from "react";
import type { Voice } from "@/commands/commands";
import { say } from "@/commands/say";
import { useCommands } from "@/commands/use-commands";
import { LANGUAGES, languageName, type LanguageCode } from "@/lib/languages";
import { MicIcon } from "./icons";

export function LanguageScreen({
  voice,
  initial = "ta-IN",
  onContinue,
}: {
  voice: Voice;
  initial?: LanguageCode;
  onContinue(language: LanguageCode): void;
}) {
  const [selected, setSelected] = useState<LanguageCode>(initial);

  useCommands(voice, "language", (command) => {
    switch (command.do) {
      case "set_language":
        setSelected(command.language);
        return {
          did: `Picked ${languageName(command.language)}`,
          audio: [say.phrase("language_chosen", command.language)],
        };
      case "read_languages":
        return { audio: LANGUAGES.map(({ code }) => say.language(code)) };
      case "continue":
        onContinue(selected);
        return { audio: [say.phrase("help_home", selected)] };
    }
  });

  return (
    <>
      <div className="flex min-h-0 grow flex-col gap-3 overflow-y-auto px-6 pt-6 pb-2">
        <div className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-[10px] bg-amber text-ink">
            <MicIcon className="size-5" />
          </span>
          <span className="font-display text-xl font-bold">WeCode</span>
        </div>
        <h1 className="font-display text-3xl leading-tight font-bold">
          Learn DSA by talking it through.
        </h1>
        <p className="leading-normal text-soft">
          Pick the language you think in. Mix in English words, switch languages
          mid-sentence. The tutor keeps up.
        </p>
        <div
          role="group"
          aria-label="Language"
          className="grid grid-cols-2 gap-2"
        >
          {LANGUAGES.map(({ code, native, name }) => (
            <button
              key={code}
              type="button"
              aria-pressed={code === selected}
              onClick={() => setSelected(code)}
              className="rounded-2xl border border-line bg-panel px-4 py-2 text-left last:col-span-2 aria-pressed:border-amber aria-pressed:ring-1 aria-pressed:ring-amber"
            >
              <span lang={code} className="block text-[17px] font-semibold">
                {native}
              </span>
              {name !== native && (
                <span className="mt-0.5 block text-xs text-soft">{name}</span>
              )}
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-3 px-6 pt-3 pb-4">
        <button
          type="button"
          onClick={() => onContinue(selected)}
          className="min-h-14 rounded-2xl bg-amber text-base font-bold text-ink"
        >
          Continue
        </button>
        <p className="text-center text-xs leading-normal text-muted">
          Your voice is turned into text by Sarvam AI. WeCode saves the text,
          never the audio.
        </p>
      </div>
    </>
  );
}
