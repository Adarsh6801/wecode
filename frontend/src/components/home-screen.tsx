"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { Command, Reply, Voice } from "@/commands/commands";
import { say } from "@/commands/say";
import { useCommands } from "@/commands/use-commands";
import { LANGUAGES, type LanguageCode } from "@/lib/languages";
import {
  byWeek,
  continueWith,
  dailyProblem,
  searchProblems,
  toRevise,
  weekDone,
  type Difficulty,
  type LearnerProgress,
  type Mode,
  type Problem,
  type Skill,
} from "@/lib/problems";
import { DifficultyPill, ScorePill } from "./pills";
import { Stats, WeekMap } from "./progress";
import { Waking } from "./waking";

/** Enough to choose from without burying the rest of the page. */
const MAX_REVISE = 3;

const DIFFICULTIES: Difficulty[] = ["Easy", "Medium", "Hard"];

export function HomeScreen({
  voice,
  language,
  problems,
  progress,
  failed,
  onRetry,
  onChangeLanguage,
  onOpen,
  onDemo,
  onCommand,
}: {
  voice: Voice;
  language: LanguageCode;
  /** Undefined while loading. */
  problems?: Problem[];
  /** Undefined until it loads, or if that failed. */
  progress?: LearnerProgress;
  failed: boolean;
  onRetry(): void;
  onChangeLanguage(): void;
  onOpen(problem: Problem, mode?: Mode): Reply;
  /** Missing until the problems have loaded. */
  onDemo?(): void;
  /** For commands that lead somewhere else. */
  onCommand(command: Command): Reply | void;
}) {
  const weeks = useRef<HTMLElement>(null);
  const [difficulty, setDifficulty] = useState<Difficulty>();
  const [query, setQuery] = useState("");
  const [openWeek, setOpenWeek] = useState(1);
  const native = LANGUAGES.find(({ code }) => code === language)?.native;
  const searching = query.trim() !== "" || difficulty !== undefined;
  const found =
    problems && searching ? searchProblems(problems, query, difficulty) : [];
  const [now] = useState(() => new Date());
  const daily = problems && dailyProblem(problems, now);
  const revise = problems ? toRevise(problems, progress) : [];
  const upNext = problems && continueWith(problems, progress);

  function showWeek(week: number) {
    // Closing the other week moves this one, so scroll once that has happened.
    flushSync(() => setOpenWeek(week));
    weeks.current
      ?.querySelector(`[data-week="${week}"]`)
      ?.scrollIntoView({ block: "start", behavior: "smooth" });
  }

  useCommands(voice, "home", (command) => {
    switch (command.do) {
      case "open_week": {
        const week =
          problems &&
          byWeek(problems).find(({ number }) => number === command.week);
        if (!week) return;
        setQuery("");
        setDifficulty(undefined);
        // Once the full list is back on screen.
        requestAnimationFrame(() => showWeek(week.number));
        return {
          did: `Opened Week ${week.number} · ${week.topic}`,
          audio: [say.week(week.number, language)],
        };
      }
      case "search":
        setQuery(command.query);
        setDifficulty(undefined);
        return { did: `Searched for ${command.query}` };
      case "filter":
        setDifficulty(command.difficulty);
        if (!command.difficulty) setQuery("");
        return { did: `Showing ${command.difficulty ?? "all"} problems` };
      case "read_progress":
        return { audio: [say.progress(language)] };
      case "practise_weak":
        return revise.length > 0
          ? onOpen(revise[0].problem)
          : { did: "Nothing to practise again yet" };
      case "daily_problem":
        return daily && onOpen(daily);
      case "continue":
        return upNext && onOpen(upNext);
      case "interview_mode":
        return upNext && onOpen(upNext, "interview");
      case "go_back":
        onChangeLanguage();
        return { did: "Language" };
      default:
        return onCommand(command);
    }
  });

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

      {problems && !searching && (
        <>
          {onDemo && !progress?.solved && (
            <button
              type="button"
              onClick={onDemo}
              className="flex min-h-16 items-center gap-3 rounded-2xl bg-ink px-4 py-3 text-left text-white"
            >
              <span className="grow">
                <span className="block font-semibold">Try the quick demo</span>
                <span className="block text-xs text-soft">
                  Just tap the answers. No microphone needed.
                </span>
              </span>
              <span aria-hidden="true" className="text-xl text-amber-soft">
                ›
              </span>
            </button>
          )}
          <Stats progress={progress} total={problems.length} />
          {upNext && (
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onOpen(upNext)}
                className="flex min-h-26 flex-col gap-1 rounded-2xl bg-indigo p-3.5 text-left text-white"
              >
                <span className="text-[11px] text-[#c7d2fe]">
                  {progress?.last === upNext.slug ? "Continue" : "Up next"}
                </span>
                <span className="leading-snug font-semibold">
                  {upNext.title}
                </span>
                <span className="mt-auto text-[11px] text-[#c7d2fe]">
                  Week {upNext.week} · {upNext.topic}
                </span>
              </button>
              <button
                type="button"
                onClick={() => onOpen(upNext, "interview")}
                className="flex min-h-26 flex-col gap-1 rounded-2xl border border-hair bg-white p-3.5 text-left"
              >
                <span className="text-[11px] text-slate">15-minute timer</span>
                <span className="leading-snug font-semibold">
                  Mock interview
                </span>
                <span className="mt-auto text-[11px] text-slate">
                  No hints, scored at the end
                </span>
              </button>
            </div>
          )}
          {daily && (
            <DailyCard
              problem={daily}
              done={progress?.today?.includes(daily.slug) ?? false}
              onOpen={() => onOpen(daily)}
            />
          )}
          {revise.length > 0 && (
            <section
              aria-labelledby="revise-title"
              className="flex flex-col gap-2"
            >
              <div className="flex items-baseline">
                <h2 id="revise-title" className="grow text-sm font-semibold">
                  Practise again
                </h2>
                <span className="text-[11px] text-slate">
                  where you scored low
                </span>
              </div>
              {revise.slice(0, MAX_REVISE).map(({ problem, skill, score }) => (
                <button
                  key={problem.slug}
                  type="button"
                  onClick={() => onOpen(problem)}
                  className="flex min-h-14 items-center gap-2 rounded-2xl border border-hair bg-white px-3.5 py-2 text-left"
                >
                  <span className="grow text-sm font-medium">
                    {problem.title}
                    <span className="block text-xs font-normal text-slate">
                      Work on {SKILL_NAMES[skill]}
                    </span>
                  </span>
                  <span className="shrink-0 text-xs font-semibold text-[#991b1b] tabular-nums">
                    {score} / 5
                  </span>
                </button>
              ))}
            </section>
          )}
          <WeekMap problems={problems} progress={progress} onOpen={showWeek} />
        </>
      )}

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
      <div role="group" aria-label="Difficulty" className="-mt-1 flex gap-2">
        {DIFFICULTIES.map((each) => (
          <button
            key={each}
            type="button"
            aria-pressed={difficulty === each}
            onClick={() =>
              setDifficulty(difficulty === each ? undefined : each)
            }
            className="min-h-11 grow rounded-full border border-edge bg-white text-[13px] aria-pressed:border-indigo aria-pressed:bg-indigo aria-pressed:font-semibold aria-pressed:text-white"
          >
            {each}
          </button>
        ))}
      </div>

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
          Loading problems… <Waking />
        </p>
      )}

      {problems && searching && (
        <section aria-label="Search results" className="flex flex-col gap-2">
          <p role="status" className="text-xs text-slate">
            {found.length === 0
              ? "No problem matches. Try fewer words, or another difficulty."
              : `${found.length} ${found.length === 1 ? "problem" : "problems"} found`}
          </p>
          <ProblemRows problems={found} progress={progress} onOpen={onOpen} />
        </section>
      )}

      {problems && !searching && (
        <>
          <section className="flex flex-col gap-2">
            <h2 className="text-sm font-semibold">Start here</h2>
            <ProblemRows
              problems={problems.filter(({ notes }) => notes === "written")}
              progress={progress}
              onOpen={onOpen}
            />
          </section>
          <section ref={weeks} className="flex flex-col gap-2">
            <h2 className="text-sm font-semibold">
              All {problems.length} problems, week by week
            </h2>
            {byWeek(problems).map((week) => (
              <div
                key={week.number}
                data-week={week.number}
                className="scroll-mt-4 overflow-hidden rounded-2xl border border-hair bg-white"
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
                      {week.problems.length} problems ·{" "}
                      {weekDone(week, progress).solved} solved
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
                        progress={progress}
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

const SKILL_NAMES: Record<Skill, string> = {
  approach: "your approach",
  complexity: "time complexity",
  communication: "explaining clearly",
  code: "your code",
};

function DailyCard({
  problem,
  done,
  onOpen,
}: {
  problem: Problem;
  done: boolean;
  onOpen(): void;
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex min-h-16 items-center gap-2 rounded-2xl border border-hair bg-white px-3.5 py-2.5 text-left"
    >
      <span className="grow">
        <span className="block text-[11px] font-semibold text-[#b45309]">
          Problem of the day
        </span>
        <span className="block font-semibold">{problem.title}</span>
        <span className="block text-xs text-slate">
          {done
            ? "✓ Practised today"
            : `Counts for your streak · ${problem.topic}`}
        </span>
      </span>
      <DifficultyPill difficulty={problem.difficulty} />
    </button>
  );
}

function ProblemRows({
  problems,
  progress,
  onOpen,
}: {
  problems: Problem[];
  progress?: LearnerProgress;
  onOpen(problem: Problem): Reply;
}) {
  return problems.map((problem) => (
    <ProblemRow
      key={problem.slug}
      problem={problem}
      progress={progress}
      onOpen={onOpen}
      showWeek
      className="rounded-2xl border border-hair bg-white px-3.5"
    />
  ));
}

function ProblemRow({
  problem,
  progress,
  onOpen,
  showWeek = false,
  className,
}: {
  problem: Problem;
  progress?: LearnerProgress;
  onOpen(problem: Problem): Reply;
  showWeek?: boolean;
  className: string;
}) {
  const tried = progress?.problems.find(({ slug }) => slug === problem.slug);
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
      {tried && <ScorePill solved={tried.solved} score={tried.score} />}
      <DifficultyPill difficulty={problem.difficulty} />
    </button>
  );
}
