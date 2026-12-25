import { toSpokenLanguage } from './languages.js';

describe('toSpokenLanguage', () => {
  it('keeps codes Bulbul can speak', () => {
    expect(toSpokenLanguage('ml-IN')).toBe('ml-IN');
  });

  it("maps realtime's Odia code to the one other APIs use", () => {
    expect(toSpokenLanguage('or-IN')).toBe('od-IN');
  });

  it('returns undefined for languages without a voice', () => {
    expect(toSpokenLanguage('ur-IN')).toBeUndefined();
    expect(toSpokenLanguage(null)).toBeUndefined();
  });
});
