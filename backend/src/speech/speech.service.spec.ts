import { describe, expect, it, vi } from 'vitest';
import type { Bulbul } from '../sarvam/bulbul.js';
import type { ClonedVoice } from '../sarvam/cloned-voice.js';
import { SpeechService } from './speech.service.js';

function setup(voiceId?: string) {
  const bulbul = { speak: vi.fn(async () => Buffer.from('bulbul')) };
  const cloned = { voiceId, speak: vi.fn(async () => Buffer.from('cloned')) };
  const speech = new SpeechService(
    bulbul as unknown as Bulbul,
    cloned as unknown as ClonedVoice,
  );
  const say = async (text: string) =>
    (await speech.speak(text, 'ta-IN')).toString();
  return { bulbul, cloned, say };
}

describe('SpeechService', () => {
  it('uses Bulbul without a cloned voice, and remembers what it said', async () => {
    const { bulbul, cloned, say } = setup();
    expect(await say('hello')).toBe('bulbul');
    expect(await say('hello')).toBe('bulbul');
    expect(bulbul.speak).toHaveBeenCalledTimes(1);
    expect(cloned.speak).not.toHaveBeenCalled();
  });

  it('uses the cloned voice when there is one, except for long text', async () => {
    const { say } = setup('svc-1');
    expect(await say('hello')).toBe('cloned');
    expect(await say('a'.repeat(1001))).toBe('bulbul');
  });

  it('falls back to Bulbul for a while when the cloned voice fails', async () => {
    const { cloned, say } = setup('svc-1');
    cloned.speak.mockRejectedValueOnce(new Error('down'));
    expect(await say('one')).toBe('bulbul');
    expect(await say('two')).toBe('bulbul');
    expect(cloned.speak).toHaveBeenCalledTimes(1);
  });
});
