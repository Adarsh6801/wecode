import { expect, it } from "vitest";
import { isEcho } from "./echo";

const TUTOR = "சரி, அது work ஆகும். ஆனா list பெருசா இருந்தா slow. வேற எப்படி?";

it("knows the tutor's own words, but not an answer that shares a few", () => {
  expect(isEcho("ஆனா list பெருசா இருந்தா", TUTOR)).toBe(true);
  expect(isEcho("ஆனா list பெரிசா இருந்தா slow", TUTOR)).toBe(true);
  expect(isEcho("list-ஐ sort பண்ணி two pointers", TUTOR)).toBe(false);
  expect(isEcho("slow", TUTOR)).toBe(false);
  expect(isEcho("", TUTOR)).toBe(false);
});
