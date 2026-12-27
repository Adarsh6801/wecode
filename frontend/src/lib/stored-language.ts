import { useSyncExternalStore } from "react";
import { LANGUAGES, type LanguageCode } from "./languages";

const KEY = "wecode-language";
const subscribers = new Set<() => void>();
/** Kept here too, for browsers that refuse storage. */
let current: LanguageCode | undefined;

/** Undefined until the learner has picked a language on this device. */
export function storedLanguage(): LanguageCode | undefined {
  if (current) return current;
  try {
    const saved = localStorage.getItem(KEY);
    current = LANGUAGES.find(({ code }) => code === saved)?.code;
  } catch {
    // Storage is blocked, so the choice lasts until the page closes.
  }
  return current;
}

export function storeLanguage(language: LanguageCode): void {
  current = language;
  try {
    localStorage.setItem(KEY, language);
  } catch {
    // As above.
  }
  for (const subscriber of subscribers) subscriber();
}

export function useStoredLanguage(): LanguageCode | undefined {
  return useSyncExternalStore(
    (subscriber) => {
      subscribers.add(subscriber);
      return () => void subscribers.delete(subscriber);
    },
    storedLanguage,
    () => undefined,
  );
}
