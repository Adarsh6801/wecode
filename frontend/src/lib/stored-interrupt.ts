const KEY = "wecode-talk-over";

/** Whether they turned on talking over the tutor, on this device. */
export function storedInterrupt(): boolean {
  try {
    return localStorage.getItem(KEY) === "on";
  } catch {
    return false;
  }
}

export function storeInterrupt(on: boolean): void {
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    // Storage is blocked, so the choice lasts for this session.
  }
}
