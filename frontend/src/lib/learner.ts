const KEY = "wecode-learner";
let current: string | undefined;

/**
 * A random id that ties sessions to this browser, for the streak and the map.
 * There is no sign-in, and it says nothing about who the learner is.
 */
export function learnerId(): string {
  if (current) return current;
  try {
    current = localStorage.getItem(KEY) ?? undefined;
    if (!current) {
      current = newId();
      localStorage.setItem(KEY, current);
    }
  } catch {
    // Storage is blocked, so progress lasts until the page closes.
    current ??= newId();
  }
  return current;
}

/** `randomUUID` is missing on plain http, such as a phone testing over Wi-Fi. */
function newId(): string {
  if (crypto.randomUUID) return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0"));
  return [4, 6, 8, 10].reduceRight(
    (id, at) => `${id.slice(0, at * 2)}-${id.slice(at * 2)}`,
    hex.join(""),
  );
}
