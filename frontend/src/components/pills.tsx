import type { Difficulty } from "@/lib/problems";

const COLOURS: Record<Difficulty, string> = {
  Easy: "bg-[#d7f5ec] text-[#115e59]",
  Medium: "bg-[#fef0c7] text-[#92400e]",
  Hard: "bg-[#fde2e2] text-[#991b1b]",
};

export function DifficultyPill({ difficulty }: { difficulty: Difficulty }) {
  return (
    <span
      className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${COLOURS[difficulty]}`}
    >
      {difficulty}
    </span>
  );
}

/** The learner's best score, with a tick once they have solved it. */
export function ScorePill({
  solved,
  score,
}: {
  solved: boolean;
  score: number | null;
}) {
  if (!solved && score === null) return null;
  return (
    <span
      aria-label={`${solved ? "Solved" : "Tried"}${score === null ? "" : `, best score ${score} out of 5`}`}
      className={`shrink-0 text-xs font-semibold tabular-nums ${solved ? "text-[#0f766e]" : "text-slate"}`}
    >
      {solved && "✓ "}
      {score?.toFixed(1)}
    </span>
  );
}

export function AutoNotesPill() {
  return (
    <span className="shrink-0 rounded-full bg-[#eef0fb] px-2 py-0.5 text-[11px] font-semibold text-slate">
      Auto notes
    </span>
  );
}
