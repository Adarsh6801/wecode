import { describe, expect, it } from "vitest";
import { wrap } from "./score-card";

const fits = (line: string) => line.length <= 10;

describe("wrap", () => {
  it("breaks between words", () => {
    expect(wrap("one two three four", fits, 3)).toEqual([
      "one two",
      "three four",
    ]);
    expect(wrap("", fits, 3)).toEqual([]);
  });

  it("shortens what doesn't fit", () => {
    expect(wrap("one two three four five six", fits, 2)).toEqual([
      "one two",
      "three…",
    ]);
  });

  it("keeps a word that is too long whole", () => {
    expect(wrap("incomprehensible yes", fits, 2)).toEqual([
      "incomprehensible",
      "yes",
    ]);
  });
});
