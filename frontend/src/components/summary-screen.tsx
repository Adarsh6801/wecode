"use client";

import type { Score, Turn } from "@/lib/api";
import type { Problem } from "@/lib/problems";
import { nativeName } from "@/lib/languages";
import { ReplayIcon, StopIcon } from "./icons";
import { NotesCard } from "./notes-card";
import { ShareButton } from "./share-button";

const SKILLS = [
  { key: "approach", label: "Approach" },
  { key: "complexity", label: "Complexity" },
  { key: "communication", label: "Communication" },
  { key: "code", label: "Code" },
] as const;

/** How the session went, while the tutor says it aloud. */
export function SummaryScreen({
  sessionId,
  problem,
  kind,
  score,
  lastWords,
  showEnglish,
  speaking,
  next,
  onReplay,
  onStop,
  onRead,
  onAgain,
  onNext,
  onHome,
}: {
  sessionId: string;
  problem: Problem;
  /** Practice, mock interview or demo. */
  kind: string;
  score: Score;
  /** What the tutor said to wrap up. */
  lastWords?: Turn;
  showEnglish: boolean;
  speaking: boolean;
  /** The next problem still to solve. */
  next?: Problem;
  onReplay(): void;
  onStop(): void;
  onRead(): void;
  onAgain(): void;
  onNext(): void;
  onHome(): void;
}) {
  const { overall, rubric } = score;
  const reached = SKILLS.filter(({ key }) => rubric[key] !== null).length;

  return (
    <div className="flex grow flex-col gap-3.5 overflow-y-auto bg-paper px-5 pt-8 pb-6 text-ink">
      <header>
        <p className="text-[13px] text-slate">
          {kind} · Week {problem.week}
        </p>
        <div className="mt-1 flex items-end gap-3">
          <h1 className="grow font-display text-[27px] leading-tight font-bold">
            {problem.title}
          </h1>
          {overall !== null && (
            <p className="shrink-0 font-display text-[34px] leading-none font-bold text-indigo">
              {overall.toFixed(1)}
              <span className="font-sans text-sm font-medium text-slate">
                {" "}
                / 5
              </span>
            </p>
          )}
        </div>
        {reached < SKILLS.length && (
          <p className="mt-1.5 text-[13px] text-slate">
            {reached === 0
              ? "You stopped before there was anything to score."
              : `Based on the ${reached} of 4 skills you reached.`}
          </p>
        )}
      </header>

      {reached > 0 && (
        <dl className="flex flex-col gap-3 rounded-2xl border border-hair bg-white p-3.5">
          {SKILLS.map(({ key, label }) => {
            const value = rubric[key];
            return (
              <div key={key}>
                <div className="flex text-[13px]">
                  <dt className="grow">{label}</dt>
                  <dd
                    className={
                      value === null
                        ? "text-slate"
                        : "font-semibold tabular-nums"
                    }
                  >
                    {value === null ? "Not reached" : `${value} / 5`}
                  </dd>
                </div>
                <div
                  aria-hidden="true"
                  className="mt-1 h-2 overflow-hidden rounded-full bg-[#e6e9f2]"
                >
                  <div
                    className="h-full rounded-full bg-indigo"
                    style={{ width: `${(value ?? 0) * 20}%` }}
                  />
                </div>
              </div>
            );
          })}
        </dl>
      )}

      {lastWords && (
        <section
          aria-label="What your tutor said"
          className={`rounded-2xl border bg-white p-3.5 ${speaking ? "border-amber ring-1 ring-amber" : "border-hair"}`}
        >
          <div className="flex items-center text-xs font-semibold text-[#0f766e]">
            <h2 className="grow">What your tutor said</h2>
            <button
              type="button"
              onClick={speaking ? onStop : onReplay}
              aria-label={speaking ? "Stop the tutor" : "Hear this again"}
              className="-my-2.5 -mr-2.5 grid size-11 place-items-center text-ink"
            >
              {speaking ? (
                <StopIcon className="size-4" />
              ) : (
                <ReplayIcon className="size-4" />
              )}
            </button>
          </div>
          <p lang={lastWords.language} className="mt-1.5 leading-normal">
            {lastWords.text}
          </p>
          {showEnglish && lastWords.english && (
            <p className="mt-2 text-xs leading-normal text-slate">
              {lastWords.english}
            </p>
          )}
        </section>
      )}

      {reached > 0 && (
        <NotesCard
          sessionId={sessionId}
          title={problem.title}
          overall={overall}
        />
      )}

      <div className="mt-auto flex flex-col gap-2.5 pt-1">
        {reached > 0 && lastWords && (
          <ShareButton
            title={problem.title}
            kind={kind}
            language={nativeName(lastWords.language)}
            score={score}
            words={lastWords.text}
          />
        )}
        <div className="grid grid-cols-2 gap-2.5">
          <button type="button" onClick={onAgain} className={SECONDARY}>
            Practise again
          </button>
          <button type="button" onClick={onRead} className={SECONDARY}>
            Read the conversation
          </button>
        </div>
        {next && (
          <button
            type="button"
            onClick={onNext}
            className="min-h-14 rounded-2xl bg-indigo px-4 py-2 font-semibold text-white"
          >
            Next: {next.title}
          </button>
        )}
        <button
          type="button"
          onClick={onHome}
          className="min-h-11 text-sm text-slate"
        >
          All problems
        </button>
      </div>
    </div>
  );
}

const SECONDARY =
  "min-h-13 rounded-[14px] border border-edge bg-white px-2 text-sm font-semibold";
