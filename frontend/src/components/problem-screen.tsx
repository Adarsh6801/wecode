"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { languageName, type LanguageCode } from "@/lib/languages";
import {
  leetcodeUrl,
  type Mode,
  type Problem,
  type ProblemDetails,
} from "@/lib/problems";
import { BackIcon, MicIcon } from "./icons";
import { DifficultyPill, AutoNotesPill } from "./pills";

const MODES: { mode: Mode; title: string; detail: string }[] = [
  { mode: "practice", title: "Practice", detail: "Hints when you are stuck" },
  {
    mode: "interview",
    title: "Mock interview",
    detail: "15 minutes, no hints",
  },
];

export function ProblemScreen({
  problem,
  language,
  initialMode,
  onBack,
  onStart,
}: {
  problem: Problem;
  language: LanguageCode;
  initialMode: Mode;
  onBack(): void;
  onStart(mode: Mode): void;
}) {
  const [details, setDetails] = useState<ProblemDetails>();
  const [failed, setFailed] = useState(false);
  const [inEnglish, setInEnglish] = useState(false);
  const [mode, setMode] = useState<Mode>(initialMode);

  useEffect(() => {
    let left = false;
    api.problem(problem.slug, language).then(
      (loaded) => !left && setDetails(loaded),
      // The tutor tells the problem too, so the page works without this.
      () => !left && setFailed(true),
    );
    return () => {
      left = true;
    };
  }, [problem.slug, language]);

  const translated = inEnglish ? undefined : details?.translation;

  return (
    <div className="flex grow flex-col overflow-y-auto bg-paper pb-10 text-ink">
      <div className="flex items-center gap-1 px-3 pt-5 pb-1.5 text-[13px] text-slate">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to all problems"
          className="grid size-11 place-items-center text-ink"
        >
          <BackIcon className="size-5.5" />
        </button>
        Week {problem.week} · {problem.topic}
      </div>
      <div className="flex flex-col gap-3.5 px-5">
        <h1 className="font-display text-[27px] leading-tight font-bold">
          {problem.title}
        </h1>
        <div className="flex gap-2">
          <DifficultyPill difficulty={problem.difficulty} />
          {problem.notes === "auto" && <AutoNotesPill />}
        </div>
        <div className="flex flex-col gap-2 rounded-2xl border border-hair bg-white p-3.5 leading-normal">
          <p lang={translated ? language : "en"}>
            {translated ??
              details?.statement ??
              (failed ? "Your tutor will read it to you." : "Loading…")}
          </p>
          {details?.example && (
            <p className="rounded-lg bg-paper px-2.5 py-2 font-mono text-xs">
              {details.example}
            </p>
          )}
          {details?.translation && (
            <button
              type="button"
              onClick={() => setInEnglish(!inEnglish)}
              className="min-h-11 self-start text-[13px] text-indigo underline"
            >
              {inEnglish
                ? `Read in ${languageName(language)}`
                : "Read in English"}
            </button>
          )}
          {details && !details.translation && language !== "en-IN" && (
            <p className="text-xs text-slate">
              Not available in {languageName(language)} right now.
            </p>
          )}
          <a
            href={leetcodeUrl(problem.slug)}
            target="_blank"
            rel="noreferrer"
            className="py-1 text-[13px] text-indigo underline"
          >
            Full problem on LeetCode
          </a>
        </div>
        <h2 className="text-xs font-semibold text-slate">
          How do you want to practise?
        </h2>
        <div role="group" className="grid grid-cols-2 gap-2.5">
          {MODES.map((option) => (
            <button
              key={option.mode}
              type="button"
              aria-pressed={mode === option.mode}
              onClick={() => setMode(option.mode)}
              className="rounded-2xl border border-edge bg-white p-3.5 text-left aria-pressed:border-indigo aria-pressed:ring-1 aria-pressed:ring-indigo"
            >
              <span className="block font-semibold">{option.title}</span>
              <span className="mt-1 block text-xs text-slate">
                {option.detail}
              </span>
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => onStart(mode)}
          className="flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-indigo font-semibold text-white"
        >
          <MicIcon className="size-4.5" />
          Start speaking
        </button>
      </div>
    </div>
  );
}
