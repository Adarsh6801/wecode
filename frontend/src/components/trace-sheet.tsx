"use client";

import { useEffect, useRef, useState } from "react";
import { runCode } from "@/trace/run-code";
import { toMoments, type Moment } from "@/trace/trace";
import type { VoiceSession } from "@/voice/voice-session";
import { ArrayBoard } from "./array-board";

interface Step extends Moment {
  audio?: string;
}

type Progress = "running" | "explaining" | "failed" | Step[];

/** Steps through what the learner's own code really did on the example. */
export function TraceSheet({
  session,
  code,
  args,
}: {
  session: VoiceSession;
  code: string;
  args: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [progress, setProgress] = useState<Progress>("running");
  const [at, setAt] = useState(0);

  useEffect(() => dialog.current?.showModal(), []);

  useEffect(() => {
    const abort = new AbortController();
    void (async () => {
      try {
        const trace = await runCode(code, args, abort.signal);
        if (abort.signal.aborted) return;
        setProgress("explaining");
        const said = await session.explainTrace(code, trace);
        if (abort.signal.aborted) return;
        const steps = toMoments(trace).map((moment, index) => ({
          ...moment,
          ...said[index],
        }));
        setProgress(steps);
        session.sayStep(steps[0]?.audio);
      } catch {
        if (!abort.signal.aborted) setProgress("failed");
      }
    })();
    return () => abort.abort();
  }, [session, code, args]);

  const steps = typeof progress === "string" ? [] : progress;
  const step = steps[at];

  function go(to: number) {
    setAt(to);
    session.sayStep(steps[to].audio);
  }

  return (
    <dialog
      ref={dialog}
      aria-label="Trace your code"
      onClose={() => session.closeTrace()}
      className="mx-auto mt-auto mb-0 max-h-[94dvh] w-full max-w-md rounded-t-3xl bg-panel p-5 text-white backdrop:bg-black/60"
    >
      <div className="flex flex-col gap-3">
        <div className="flex items-center">
          <h2 className="grow font-display text-lg font-bold">
            Trace it with me
          </h2>
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            className="min-h-11 px-2 text-sm text-soft"
          >
            Close
          </button>
        </div>
        <p className="font-mono text-xs break-words text-soft">
          Example: {args}
        </p>
        <Code code={code} line={step?.line} isProblem={step?.isProblem} />
        {step?.board && <ArrayBoard board={step.board} />}
        {step && <Variables step={step} />}
        <div aria-live="polite" className="min-h-14 text-[15px] leading-normal">
          {step ? (
            <>
              {step.skipped && (
                <p className="mb-1 text-xs text-muted">
                  {step.skipped} similar steps skipped
                </p>
              )}
              <p className={step.isProblem ? "text-amber-soft" : ""}>
                {step.text}
              </p>
            </>
          ) : (
            <p className="text-soft">{waiting(progress)}</p>
          )}
        </div>
        {step && (
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
            <button
              type="button"
              disabled={at === 0}
              onClick={() => go(at - 1)}
              className="min-h-13 rounded-2xl border border-line font-semibold disabled:opacity-40"
            >
              Back
            </button>
            <span className="text-xs text-soft">
              {at + 1} of {steps.length}
            </span>
            <button
              type="button"
              onClick={() => go(at + 1 < steps.length ? at + 1 : 0)}
              className="min-h-13 rounded-2xl bg-amber font-bold text-ink"
            >
              {at + 1 < steps.length ? "Next" : "Start again"}
            </button>
          </div>
        )}
      </div>
    </dialog>
  );
}

function waiting(progress: Progress): string {
  if (progress === "running") {
    return "Running your code… The first time, Python takes a moment to load.";
  }
  if (progress === "explaining") return "Putting each step into words…";
  if (progress === "failed") {
    return "Python couldn’t load. Check your connection, then close this and try again.";
  }
  return "Your code ran, but there was nothing to show. Put your solution in a function and send it again.";
}

function Code({
  code,
  line,
  isProblem,
}: {
  code: string;
  line?: number;
  isProblem?: boolean;
}) {
  const current = useRef<HTMLLIElement>(null);
  useEffect(() => {
    current.current?.scrollIntoView({ block: "nearest" });
  }, [line]);

  return (
    <ol className="max-h-[34dvh] overflow-auto rounded-2xl border border-line bg-ink py-2.5 font-mono text-[13px] leading-relaxed">
      {code.split("\n").map((text, index) => {
        const here = index + 1 === line;
        const colour = isProblem ? "bg-[#7f1d1d]" : "bg-indigo";
        return (
          <li
            key={index}
            ref={here ? current : undefined}
            aria-current={here ? "step" : undefined}
            className={`flex w-max min-w-full pr-3.5 whitespace-pre ${here ? colour : ""}`}
          >
            <span
              aria-hidden="true"
              className="w-9 shrink-0 pr-2.5 text-right text-muted select-none"
            >
              {index + 1}
            </span>
            {text || " "}
          </li>
        );
      })}
    </ol>
  );
}

function Variables({ step }: { step: Step }) {
  return (
    <ul
      aria-label="Variables"
      className="flex flex-wrap gap-1.5 font-mono text-xs"
    >
      {Object.entries(step.vars).map(([name, value]) => (
        <li
          key={name}
          className={`max-w-full rounded-lg border px-2 py-1 break-words ${
            step.changed.includes(name)
              ? "border-amber text-amber-soft"
              : "border-line text-soft"
          }`}
        >
          {name} = {value}
        </li>
      ))}
    </ul>
  );
}
