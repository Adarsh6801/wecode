import { describe, expect, it } from "vitest";
import { demoLanguage, demoSteps } from "./demo";

describe("demo", () => {
  it("switches language once, and comes back", () => {
    const languages = demoSteps("ta-IN").map((step) =>
      step.kind === "say" ? step.language : step.kind,
    );
    expect(languages).toEqual(["ta-IN", "ml-IN", "ta-IN", "code", "code"]);
  });

  it("uses English where there is no demo, and shows no subtitle for it", () => {
    expect(demoLanguage("bn-IN")).toBe("en-IN");
    const [first, second] = demoSteps("bn-IN");
    expect(first).toMatchObject({ language: "en-IN", english: undefined });
    expect(second).toMatchObject({ language: "hi-IN" });
    expect(second).toHaveProperty(
      "english",
      expect.stringContaining("hashmap"),
    );
  });
});
