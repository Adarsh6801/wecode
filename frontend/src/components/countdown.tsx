"use client";

import { useEffect, useState } from "react";

/** Minutes and seconds until a time from `performance.now()`. */
export function Countdown({ until }: { until: number }) {
  const [seconds, setSeconds] = useState<number>();

  useEffect(() => {
    const tick = () =>
      setSeconds(Math.max(0, Math.ceil((until - performance.now()) / 1000)));
    tick();
    const timer = setInterval(tick, 500);
    return () => clearInterval(timer);
  }, [until]);

  if (seconds === undefined) return null;
  const low = seconds <= 60;
  return (
    <span
      role="timer"
      className={`rounded-full px-2.5 py-1 tabular-nums ${low ? "bg-[#fde2e2] font-semibold text-[#991b1b]" : "bg-panel text-amber-soft"}`}
    >
      {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")} left
    </span>
  );
}
