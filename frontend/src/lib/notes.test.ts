import { expect, it } from "vitest";
import { notesMessage, whatsappUrl } from "./notes";

it("writes the notes as a message", () => {
  const message = notesMessage("Two Sum", 4, {
    language: "ta-IN",
    parts: [{ heading: "யோசனை", text: "ஒரு hashmap", english: "A hashmap" }],
  });
  expect(message).toBe(
    "*Two Sum* · 4.0 / 5\n\n*யோசனை*\nஒரு hashmap\n_A hashmap_\n\nWeCode: https://wecode.devadarsh.xyz",
  );
  const { searchParams } = new URL(whatsappUrl(message));
  expect(searchParams.get("text")).toBe(message);
});
