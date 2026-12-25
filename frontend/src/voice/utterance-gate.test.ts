import { beforeEach, describe, expect, it } from "vitest";
import { toPcm16, UtteranceGate } from "./utterance-gate";

const FRAME = 512;
const frame = () => new Float32Array(FRAME);

describe("UtteranceGate", () => {
  let log: string[];
  let samples: number;
  let gate: UtteranceGate;

  beforeEach(() => {
    log = [];
    samples = 0;
    gate = new UtteranceGate({
      onStart: () => log.push("start"),
      onAudio: (pcm) => {
        log.push("audio");
        samples += pcm.byteLength / 2;
      },
      onEnd: () => log.push("end"),
    });
  });
  const feed = (count: number) => {
    for (let i = 0; i < count; i += 1) gate.frame(frame());
  };

  it("sends nothing until speech is confirmed", () => {
    feed(100);
    gate.speechMaybe();
    feed(5);
    gate.misfire();
    feed(5);
    expect(log).toEqual([]);
  });

  it("includes a short lead-in and everything since the possible start", () => {
    feed(100);
    gate.speechMaybe();
    feed(40);
    gate.begin();
    expect(log).toEqual(["start", "audio"]);
    const leadIn = samples - 40 * FRAME;
    expect(leadIn).toBeGreaterThanOrEqual(0.4 * 16_000);
    expect(leadIn).toBeLessThan(0.5 * 16_000);
  });

  it("sends every sample of an utterance, then ends it once", () => {
    gate.begin();
    feed(10);
    gate.end();
    gate.end();
    expect(samples).toBe(10 * FRAME);
    expect(log.at(-1)).toBe("end");
    expect(log.filter((entry) => entry === "end")).toHaveLength(1);
  });

  it("ends an utterance before the 30 second limit", () => {
    gate.begin();
    feed(1000);
    expect(log.filter((entry) => entry === "end")).toHaveLength(1);
    expect(samples).toBeLessThan(30 * 16_000);
  });

  it("drops a cancelled utterance silently", () => {
    gate.begin();
    feed(1);
    gate.reset();
    gate.end();
    expect(log).toEqual(["start"]);
  });
});

describe("toPcm16", () => {
  it("scales and clamps to 16 bits, little-endian", () => {
    const pcm = toPcm16(
      [new Float32Array([0, 1]), new Float32Array([-1, 2])],
      4,
    );
    expect([...new Int16Array(pcm)]).toEqual([0, 32767, -32767, 32767]);
  });
});
