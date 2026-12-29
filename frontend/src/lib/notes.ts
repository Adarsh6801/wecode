import type { LessonNotes } from "./api";

const SITE = "https://wecode.devadarsh.xyz";

/**
 * The notes as a message. WhatsApp shows words between stars in bold, and
 * words between underscores in italics.
 */
export function notesMessage(
  title: string,
  overall: number | null,
  { parts }: LessonNotes,
): string {
  const score = overall === null ? "" : ` · ${overall.toFixed(1)} / 5`;
  return [
    `*${title}*${score}`,
    ...parts.map(
      ({ heading, text, english }) =>
        `*${heading}*\n${text}${english ? `\n_${english}_` : ""}`,
    ),
    `WeCode: ${SITE}`,
  ].join("\n\n");
}

/** Opens the app on a phone and WhatsApp Web on a computer. */
export const whatsappUrl = (message: string) =>
  `https://wa.me/?text=${encodeURIComponent(message)}`;
