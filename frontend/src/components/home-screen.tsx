"use client";

import { useState } from "react";
import { LANGUAGES, type LanguageCode } from "@/lib/languages";
import { byWeek, searchProblems, type Problem } from "@/lib/problems";
import { DifficultyPill, ReadyPill } from "./pills";

export function HomeScreen({
  language,
  problems,
  failed,
  onRetry,
  onChangeLanguage,
  onOpen,
}: {
  language: LanguageCode;
  /** Undefined while loading. */
  problems?: Problem[];
  failed: boolean;
  onRetry(): void;
  onChangeLanguage(): void;
  onOpen(problem: Problem): void;
}) {
  const [query, setQuery] = useState("");
  const [openWeek, setOpenWeek] = useState(1);
  const native = LANGUAGES.find(({ code }) => code === language)?.native;
  const searching = query.trim() !== "";
  const found = problems && searching ? searchProblems(problems, query) : [];

  return (
    <div className="flex grow flex-col gap-4 overflow-y-auto bg-paper px-5 pt-6 pb-10 text-ink">
      <header className="flex items-center gap-2">
        <h1 className="grow font-display text-[22px] font-bold">
          What shall we solve?
        </h1>
        <button
          type="button"
          lang={language}
          onClick={onChangeLanguage}
          aria-label={`Change language. Now ${native}`}
          className="min-h-11 rounded-full border border-edge bg-white px-3.5 text-[13px]"
        >
          {native}
        </button>
      </header>

      <label className="flex flex-col gap-1.5 text-xs text-slate">
        Find a problem
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Try Two Sum or Graphs"
          className="min-h-12 rounded-2xl border border-edge bg-white px-3.5 text-base text-ink"
        />
      </label>

      {failed && (
        <div role="alert" className="flex flex-col gap-3 text-sm text-slate">
          The problems couldn’t load. Check your connection and try again.
          <button
            type="button"
            onClick={onRetry}
            className="min-h-12 rounded-2xl bg-indigo font-semibold text-white"
          >
            Try again
          </button>
        </div>
      )}
      {!problems && !failed && (
        <p role="status" className="text-sm text-slate">
          Loading problems…
        </p>
      )}

      {problems && searching && (
        <section aria-label="Search results" className="flex flex-col gap-2">
          <p role="status" className="text-xs text-slate">
            {found.length === 0
              ? "No problem matches. Try fewer words."
              : `${found.length} ${found.length === 1 ? "problem" : "problems"} found`}
          </p>
          <ProblemRows problems={found} onOpen={onOpen} />
        </section>
      )}

      {problems && !searching && (
        <>
          <section className="flex flex-col gap-2">
            <h2 className="text-sm font-semibold">Ready with your tutor</h2>
            <ProblemRows
              problems={problems.filter(({ ready }) => ready)}
              onOpen={onOpen}
            />
          </section>
          <section className="flex flex-col gap-2">
            <h2 className="text-sm font-semibold">
              All {problems.length} problems, week by week
            </h2>
            {byWeek(problems).map((week) => (
              <div
                key={week.number}
                className="overflow-hidden rounded-2xl border border-hair bg-white"
              >
                <button
                  type="button"
                  aria-expanded={openWeek === week.number}
                  onClick={() =>
                    setOpenWeek(openWeek === week.number ? 0 : week.number)
                  }
                  className="flex min-h-14 w-full items-center gap-2.5 px-3.5 py-2.5 text-left"
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-[#eef0fb] text-[13px] font-bold text-[#312e81]">
                    {week.number}
                  </span>
                  <span className="grow">
                    <span className="block font-semibold">{week.topic}</span>
                    <span className="block text-xs text-slate">
                      {week.problems.length} problems
                    </span>
                  </span>
                  <span aria-hidden="true" className="text-lg text-slate">
                    {openWeek === week.number ? "−" : "+"}
                  </span>
                </button>
                {openWeek === week.number && (
                  <div className="border-t border-hair px-2 py-1.5">
                    {week.problems.map((problem) => (
                      <ProblemRow
                        key={problem.slug}
                        problem={problem}
                        onOpen={onOpen}
                        className="px-2"
                      />
                    ))}
                  </div>
                )}
              </div>
            ))}
          </section>
        </>
      )}
    </div>
  );
}

function ProblemRows({
  problems,
  onOpen,
}: {
  problems: Problem[];
  onOpen(problem: Problem): void;
}) {
  return problems.map((problem) => (
    <ProblemRow
      key={problem.slug}
      problem={problem}
      onOpen={onOpen}
      showWeek
      className="rounded-2xl border border-hair bg-white px-3.5"
    />
  ));
}

function ProblemRow({
  problem,
  onOpen,
  showWeek = false,
  className,
}: {
  problem: Problem;
  onOpen(problem: Problem): void;
  showWeek?: boolean;
  className: string;
}) {
  return (
    <button
      type="button"
      onClick={() => onOpen(problem)}
      className={`flex min-h-12 w-full items-center gap-2 py-2 text-left ${className}`}
    >
      <span className="grow text-sm font-medium">
        {problem.title}
        {showWeek && (
          <span className="block text-xs font-normal text-slate">
            Week {problem.week} · {problem.topic}
          </span>
        )}
      </span>
      {!showWeek && problem.ready && <ReadyPill />}
      <DifficultyPill difficulty={problem.difficulty} />
    </button>
  );
}
