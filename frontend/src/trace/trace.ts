import type { Board } from "@/lib/api";

/** What public/trace/tracer.py reports. */
export interface TraceStep {
  line: number;
  /** Variables that changed on this line. */
  changes: Record<string, string>;
  /** Every variable after this line. */
  vars: Record<string, string>;
  board: {
    name: string;
    values: string[];
    hidden: number;
    pointers: Record<string, number>;
  } | null;
  returned: string | null;
  /** How many steps of a long run were left out before this one. */
  skipped?: number;
}

export interface TraceProblem {
  kind: "syntax" | "error" | "endless";
  line?: number | null;
  message?: string | null;
}

export interface Trace {
  steps: TraceStep[];
  problem: TraceProblem | null;
}

/** One stop on the way through the learner's code. */
export interface Moment {
  line?: number;
  vars: Record<string, string>;
  changed: string[];
  board?: Board;
  skipped?: number;
  /** What happened, for when the tutor's words are missing. */
  text: string;
  isProblem: boolean;
}

export function toMoments({ steps, problem }: Trace): Moment[] {
  let board: Board | undefined;
  const moments = steps.map((step): Moment => {
    board = step.board ? nextBoard(board, step.board) : undefined;
    const facts = Object.entries(step.changes).map(
      ([name, value]) => `${name} = ${value}`,
    );
    if (step.returned !== null) facts.push(`Returns ${step.returned}`);
    return {
      line: step.line,
      vars: step.vars,
      changed: Object.keys(step.changes),
      board,
      skipped: step.skipped,
      text: facts.join(", "),
      isProblem: false,
    };
  });
  if (problem) {
    const last = moments.at(-1);
    moments.push({
      line: problem.line ?? undefined,
      vars: last?.vars ?? {},
      changed: [],
      board: last?.board,
      text: problemText(problem),
      isProblem: true,
    });
  }
  return moments;
}

function problemText({ kind, message }: TraceProblem): string {
  if (kind === "endless") {
    return "Stopped here: your code kept running and may never end.";
  }
  return kind === "syntax"
    ? `Python can’t read this line: ${message}`
    : `Your code stops here: ${message}`;
}

/** Keeps each value's id when it moves, so the page can slide it across. */
function nextBoard(
  before: Board | undefined,
  { name, values, hidden, pointers }: NonNullable<TraceStep["board"]>,
): Board {
  const old = before?.name === name ? before.cells : [];
  const unused = new Set(old.filter(({ value }, i) => values[i] !== value));
  let nextId = Math.max(-1, ...old.map(({ id }) => id)) + 1;
  const cells = values.map((value, index) => {
    if (old[index]?.value === value) return old[index];
    const moved = [...unused].find((cell) => cell.value === value);
    if (moved) unused.delete(moved);
    return moved ?? { id: nextId++, value };
  });
  return {
    name,
    cells,
    hidden,
    pointers: Object.entries(pointers).map(([name, index]) => ({
      name,
      index,
    })),
    marked: old.length
      ? cells.flatMap(({ value }, i) => (old[i]?.value === value ? [] : [i]))
      : [],
  };
}
