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

/** Fixed greetings, so the first thing a learner hears needs no model call. */
export const GREETINGS: Record<LanguageCode, string> = {
  'ta-IN': 'வணக்கம்! நான் உங்க Pesu Code tutor. இன்னைக்கு என்ன practice பண்ணலாம்?',
  'ml-IN': 'നമസ്കാരം! ഞാൻ നിങ്ങളുടെ Pesu Code tutor. ഇന്ന് എന്ത് practice ചെയ്യാം?',
  'hi-IN': 'नमस्ते! मैं आपकी Pesu Code tutor हूँ। आज क्या practice करें?',
  'te-IN': 'నమస్కారం! నేను మీ Pesu Code tutor. ఈరోజు ఏం practice చేద్దాం?',
  'kn-IN': 'ನಮಸ್ಕಾರ! ನಾನು ನಿಮ್ಮ Pesu Code tutor. ಇವತ್ತು ಏನು practice ಮಾಡೋಣ?',
  'bn-IN': 'নমস্কার! আমি আপনার Pesu Code tutor. আজ কী practice করবেন?',
  'mr-IN': 'नमस्कार! मी तुमची Pesu Code tutor. आज काय practice करूया?',
  'gu-IN': 'નમસ્તે! હું તમારી Pesu Code tutor છું. આજે શું practice કરીએ?',
  'pa-IN': 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ! ਮੈਂ ਤੁਹਾਡਾ Pesu Code tutor ਹਾਂ। ਅੱਜ ਕੀ practice ਕਰੀਏ?',
  'od-IN': 'ନମସ୍କାର! ମୁଁ ଆପଣଙ୍କ Pesu Code tutor। ଆଜି କଣ practice କରିବା?',
  'en-IN': 'Hi! I am your Pesu Code tutor. What shall we practise today?',
};
