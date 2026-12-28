export const LANGUAGES = [
  { code: "ta-IN", native: "தமிழ்", name: "Tamil" },
  { code: "ml-IN", native: "മലയാളം", name: "Malayalam" },
  { code: "hi-IN", native: "हिन्दी", name: "Hindi" },
  { code: "te-IN", native: "తెలుగు", name: "Telugu" },
  { code: "kn-IN", native: "ಕನ್ನಡ", name: "Kannada" },
  { code: "bn-IN", native: "বাংলা", name: "Bengali" },
  { code: "mr-IN", native: "मराठी", name: "Marathi" },
  { code: "gu-IN", native: "ગુજરાતી", name: "Gujarati" },
  { code: "pa-IN", native: "ਪੰਜਾਬੀ", name: "Punjabi" },
  { code: "od-IN", native: "ଓଡ଼ିଆ", name: "Odia" },
  { code: "en-IN", native: "English", name: "English" },
] as const;

export type LanguageCode = (typeof LANGUAGES)[number]["code"];

/** Undefined for languages the tutor can't speak. */
export function languageName(code: string | undefined): string | undefined {
  // Live captions use a different code for Odia from the rest of the app.
  const known = code === "or-IN" ? "od-IN" : code;
  return LANGUAGES.find((language) => language.code === known)?.name;
}

/** The language's own name for itself. */
export const nativeName = (code: string): string =>
  LANGUAGES.find((language) => language.code === code)?.native ?? code;
