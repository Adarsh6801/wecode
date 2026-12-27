import {
  byWeek,
  weekDone,
  type LearnerProgress,
  type Problem,
} from "@/lib/problems";

export function Stats({
  progress,
  total,
}: {
  progress?: LearnerProgress;
  total: number;
}) {
  const stats = [
    {
      value: progress?.streak,
      label: "day streak",
      note:
        progress && progress.streak > 0 && !progress.practisedToday
          ? "Practise today to keep it"
          : undefined,
      className: "text-[#b45309]",
    },
    { value: progress?.solved, of: total, label: "solved" },
    { value: progress?.minutes, label: "minutes practised" },
  ];
  return (
    <dl className="grid grid-cols-3 gap-2">
      {stats.map(({ value, of, label, note, className }) => (
        <div
          key={label}
          className="flex flex-col-reverse justify-end rounded-[14px] border border-hair bg-white p-3"
        >
          <dt className="text-[11px] leading-snug text-slate">
            {label}
            {note && <span className="block text-[#b45309]">{note}</span>}
          </dt>
          <dd
            className={`font-display text-xl font-bold tabular-nums ${className ?? ""}`}
          >
            {value ?? "–"}
            {of !== undefined && (
              <span className="font-sans text-xs font-medium text-slate">
                {" "}
                / {of}
              </span>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** From nothing solved to all solved. Text stays readable on each. */
const SHADES = [
  "bg-[#eef0fb] text-[#312e81]",
  "bg-[#c7d2fe] text-[#312e81]",
  "bg-[#818cf8] text-ink",
  "bg-[#4f46e5] text-white",
  "bg-[#312e81] text-white",
];

function shade(share: number): string {
  // The first solved problem always shows, and the darkest means all of them.
  if (share === 0) return SHADES[0];
  if (share === 1) return SHADES[4];
  return SHADES[1 + Math.min(2, Math.floor(share * 3))];
}

/** One square a week, darker as more of it is solved. */
export function WeekMap({
  problems,
  progress,
  onOpen,
}: {
  problems: Problem[];
  progress?: LearnerProgress;
  onOpen(week: number): void;
}) {
  return (
    <section
      aria-labelledby="map-title"
      className="flex flex-col gap-2.5 rounded-2xl border border-hair bg-white p-3.5"
    >
      <div className="flex items-baseline">
        <h2 id="map-title" className="grow font-semibold">
          Your 12-week map
        </h2>
        <span className="text-[11px] text-slate">darker = more solved</span>
      </div>
      <div className="grid grid-cols-6 gap-1.5">
        {byWeek(problems).map((week) => {
          const { solved, share } = weekDone(week, progress);
          return (
            <button
              key={week.number}
              type="button"
              onClick={() => onOpen(week.number)}
              aria-label={`Week ${week.number}, ${week.topic}: ${solved} of ${week.problems.length} solved`}
              className={`flex min-h-12 flex-col items-center justify-center rounded-[10px] text-[13px] font-semibold ${shade(share)}`}
            >
              {week.number}
              <span className="text-[10px] font-normal tabular-nums">
                {solved}/{week.problems.length}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
