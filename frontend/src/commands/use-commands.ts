import { useEffect, useEffectEvent } from "react";
import type { RunCommand, Screen, Voice } from "./commands";

/** Takes the learner's commands while a screen or sheet is showing. */
export function useCommands(voice: Voice, screen: Screen, run: RunCommand) {
  const latest = useEffectEvent(run);
  useEffect(
    () => voice.listen(screen, (command) => latest(command)),
    [voice, screen],
  );
}
