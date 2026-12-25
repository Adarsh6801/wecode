"use client";

import { useState } from "react";
import { LANGUAGES, type LanguageCode } from "@/lib/languages";
import { MicIcon } from "./icons";

export function LanguageScreen({
  onStart,
}: {
  onStart(language: LanguageCode): void;
}) {
  const [selected, setSelected] = useState<LanguageCode>("ta-IN");

  return (
    <>
      <div className="flex min-h-0 grow flex-col gap-4 overflow-y-auto px-6 pt-10 pb-4">
        <div className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-[10px] bg-amber text-ink">
            <MicIcon className="size-5" />
          </span>
          <span className="font-display text-xl font-bold">Pesu Code</span>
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
          className="grid grid-cols-2 gap-2.5"
        >
          {LANGUAGES.map(({ code, native, name }) => (
            <button
              key={code}
              type="button"
              aria-pressed={code === selected}
              onClick={() => setSelected(code)}
              className="rounded-2xl border border-line bg-panel px-4 py-3 text-left aria-pressed:border-amber aria-pressed:ring-1 aria-pressed:ring-amber"
            >
              <span lang={code} className="block text-[17px] font-semibold">
                {native}
              </span>
              <span className="mt-0.5 block text-xs text-soft">{name}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-3 px-6 pt-3 pb-7">
        <button
          type="button"
          onClick={() => onStart(selected)}
          className="min-h-14 rounded-2xl bg-amber text-base font-bold text-ink"
        >
          Start learning
        </button>
        <p className="text-center text-xs leading-normal text-muted">
          Your voice is turned into text by Sarvam AI. Pesu Code saves the text,
          never the audio.
        </p>
      </div>
    </>
  );
}
