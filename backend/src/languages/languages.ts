/** The 11 languages Bulbul v4 Flash can speak, with the voice for each. */
export const LANGUAGES = {
  'ta-IN': { name: 'Tamil', speaker: 'nila_ta_customer' },
  'ml-IN': { name: 'Malayalam', speaker: 'anagha_ml_companion' },
  'hi-IN': { name: 'Hindi', speaker: 'sanchita_hi_edtech' },
  'te-IN': { name: 'Telugu', speaker: 'sravani_te_companion' },
  'kn-IN': { name: 'Kannada', speaker: 'chaitra_kn_conversation' },
  'bn-IN': { name: 'Bengali', speaker: 'roopa_bn_conversational' },
  'mr-IN': { name: 'Marathi', speaker: 'ishita_mr_conversational' },
  'gu-IN': { name: 'Gujarati', speaker: 'pooja_gu_conversational' },
  'pa-IN': { name: 'Punjabi', speaker: 'anand_pa_conversation' },
  'od-IN': { name: 'Odia', speaker: 'jyotirmayee_or_edtech' },
  'en-IN': { name: 'English', speaker: 'simran_en_edtech' },
} as const;

export type LanguageCode = keyof typeof LANGUAGES;

export const LANGUAGE_CODES = Object.keys(LANGUAGES) as [
  LanguageCode,
  ...LanguageCode[],
];

/**
 * Turns a code from Saaras into one the app can speak. Saaras realtime calls
 * Odia `or-IN` where every other Sarvam API uses `od-IN`, and it can detect
 * languages Bulbul has no voice for, which return undefined.
 */
export function toSpokenLanguage(
  code: string | null | undefined,
): LanguageCode | undefined {
  const normalised = code === 'or-IN' ? 'od-IN' : code;
  return LANGUAGE_CODES.find((known) => known === normalised);
}
