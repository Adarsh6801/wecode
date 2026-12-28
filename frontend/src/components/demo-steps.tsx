"use client";

import { demoSteps } from "@/lib/demo";
import { languageName } from "@/lib/languages";
import type { VoiceSession, VoiceState } from "@/voice/voice-session";

/** The next answer of the demo, sent with a tap. */
export function DemoSteps({
  session,
  state,
  onTrace,
}: {
  session: VoiceSession;
  state: VoiceState;
  onTrace(code: string): void;
}) {
  const steps = demoSteps(session.language);
  // Counted by replies, so an answer stays in place until the tutor has replied.
  const done = state.turns.filter(({ role }) => role === "tutor").length - 1;
  const step = steps[Math.max(done, 0)];
  // A tap while the tutor talks cuts it off, so nobody has to wait.
  const busy = state.phase === "thinking" || state.phase === "connecting";
  const sent = state.turns.findLast(({ code }) => code !== undefined)?.code;
  if (!step) return null;

  return (
    <section
      aria-label="Demo"
      className="flex flex-col gap-2 border-t border-hairline px-4 pt-3 pb-4"
    >
      <p className="flex text-xs text-muted">
        <span className="grow">
          {busy
            ? "The tutor is thinking…"
            : "Tap to answer. No microphone needed."}
        </span>
        {Math.max(done, 0) + 1} of {steps.length}
      </p>
      {step.kind === "code" && step.fixed && sent && (
        <button
          type="button"
          disabled={busy}
          onClick={() => onTrace(sent)}
          className="min-h-12 rounded-2xl border border-amber px-4 font-semibold text-amber-soft disabled:opacity-40"
        >
          Watch that code run, step by step
        </button>
      )}
      <button
        type="button"
        disabled={busy}
        onClick={() =>
          void (step.kind === "say"
            ? session.type(step.text, step.language)
            : session.sendCode(step.code))
        }
        className="rounded-2xl bg-amber px-4 py-3 text-left text-ink disabled:opacity-40"
      >
        {step.kind === "say" ? (
          <>
            <span className="block text-xs font-semibold opacity-75">
              {step.language === session.language
                ? `Say in ${languageName(step.language)}`
                : `Now switch to ${languageName(step.language)}`}
            </span>
            <span lang={step.language} className="block font-semibold">
              {step.text}
            </span>
            {step.english && (
              <span className="mt-0.5 block text-xs">{step.english}</span>
            )}
          </>
        ) : (
          <>
            <span className="block font-semibold">
              {step.fixed ? "Send the fixed code" : "Send my code"}
            </span>
            <span className="block text-xs">
              {step.fixed
                ? "It returns both positions now."
                : "It has a mistake on purpose. See if the tutor finds it."}
            </span>
          </>
        )}
      </button>
    </section>
  );
}
