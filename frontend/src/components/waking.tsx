"use client";

import { useEffect, useState } from "react";

/** Free hosting sleeps when idle, and takes about half a minute to wake. */
const SLOW_AFTER_MS = 4_000;

/** Explains a long wait. Render it only while waiting. */
export function Waking() {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), SLOW_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);
  return slow && "Waking up the tutor. This can take up to a minute.";
}
