import type { LanguageCode } from "./languages";

/** One answer in the demo, ready to tap. */
export type DemoStep =
  | { kind: "say"; text: string; english?: string; language: LanguageCode }
  | { kind: "code"; code: string; fixed: boolean };

export const DEMO_PROBLEM = "two-sum";

const LINES = {
  "en-IN": [
    "I would check every pair with two loops.",
    "I'll remember the numbers I've seen in a hashmap, and for each number look up target minus that number.",
    "O of n, because we go through the list only once.",
  ],
  "ta-IN": [
    "ரெண்டு loop போட்டு every pair-ஐயும் check பண்ணுவேன்.",
    "பார்த்த numbers-ஐ hashmap-ல store பண்ணி, target minus current number இருக்கான்னு பார்ப்பேன்.",
    "O(n), ஏன்னா list-ஐ ஒரு தடவை மட்டும் பாக்கறோம்.",
  ],
  "ml-IN": [
    "രണ്ട് loop ഇട്ട് every pair check ചെയ്യും.",
    "കണ്ട numbers ഒരു hashmap-ൽ store ചെയ്ത്, target minus current number ഉണ്ടോ എന്ന് നോക്കും.",
    "O(n), കാരണം list ഒരു തവണ മാത്രമേ നോക്കുന്നുള്ളൂ.",
  ],
  "hi-IN": [
    "दो loop लगाकर हर pair check करूँगा।",
    "देखे हुए numbers को hashmap में रखूँगा, और देखूँगा कि target minus current number उसमें है या नहीं।",
    "O(n), क्योंकि list को सिर्फ़ एक बार देखते हैं।",
  ],
} satisfies Partial<Record<LanguageCode, [string, string, string]>>;

type DemoLanguage = keyof typeof LINES;

/** The second answer is in another language, to show that the tutor follows. */
const SWITCH: Record<DemoLanguage, DemoLanguage> = {
  "en-IN": "hi-IN",
  "ta-IN": "ml-IN",
  "ml-IN": "ta-IN",
  "hi-IN": "ta-IN",
};

/** English when the learner's language has no demo. */
export const demoLanguage = (language: LanguageCode): DemoLanguage =>
  language in LINES ? (language as DemoLanguage) : "en-IN";

const code = (result: string) => `def two_sum(nums, target):
    seen = {}
    for i, n in enumerate(nums):
        if target - n in seen:
            return ${result}
        seen[n] = i`;

export function demoSteps(language: LanguageCode): DemoStep[] {
  const first = demoLanguage(language);
  const say = (line: 0 | 1 | 2, spoken: DemoLanguage): DemoStep => ({
    kind: "say",
    text: LINES[spoken][line],
    english: spoken === "en-IN" ? undefined : LINES["en-IN"][line],
    language: spoken,
  });
  return [
    say(0, first),
    say(1, SWITCH[first]),
    say(2, first),
    { kind: "code", code: code("[i, i]"), fixed: false },
    { kind: "code", code: code("[seen[target - n], i]"), fixed: true },
  ];
}
