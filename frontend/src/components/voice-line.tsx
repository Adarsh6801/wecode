"use client";

import { useSyncExternalStore } from "react";
import { HELP, type Screen, type Voice } from "@/commands/commands";

/** Shows a sheet's voice control, since the sheet covers the usual place. */
export function VoiceLine({ voice, screen }: { voice: Voice; screen: Screen }) {
  const { phase, caption, notice } = useSyncExternalStore(
    voice.subscribe,
    voice.getState,
    voice.getState,
  );
  const words = HELP[screen].commands
    .slice(0, 3)
    .map(({ say }) => `“${say}”`)
    .join(", ");

  let text = voice.handsFree ? `Say ${words}` : "";
  // The microphone is paused then, so inviting them to talk would mislead.
  if (phase === "speaking" && voice.handsFree) {
    text = "Speaking. You can talk when it finishes.";
  } else if (phase === "hearing" || phase === "thinking")
    text = caption || "Listening…";
  else if (notice === "not_understood") {
    text = `I didn’t get that. Say ${words}.`;
  }
  return (
    <p role="status" className="min-h-4 text-xs text-amber-soft">
      {text}
    </p>
  );
}
