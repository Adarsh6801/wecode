import type { Score } from "./api";

export interface CardContent {
  title: string;
  /** Practice, mock interview or demo. */
  kind: string;
  /** The language's own name for itself. */
  language: string;
  score: Score;
  /** What the tutor said at the end. */
  words?: string;
}

const SKILLS = [
  ["approach", "Approach"],
  ["complexity", "Complexity"],
  ["communication", "Communication"],
  ["code", "Code"],
] as const;

const WIDTH = 1080;
const HEIGHT = 1350;
const EDGE = 90;

/** Splits text into lines that fit, and ends with … when there are too many. */
export function wrap(
  text: string,
  fits: (line: string) => boolean,
  maxLines: number,
): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const longer = line ? `${line} ${word}` : word;
    if (line && !fits(longer)) {
      lines.push(line);
      line = word;
    } else line = longer;
  }
  if (line) lines.push(line);
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  let last = kept[maxLines - 1];
  while (last.includes(" ") && !fits(`${last}…`)) {
    last = last.slice(0, last.lastIndexOf(" "));
  }
  kept[maxLines - 1] = `${last}…`;
  return kept;
}

/** Draws the picture a learner can post after a session. */
export async function drawScoreCard(card: CardContent): Promise<Blob> {
  await document.fonts.ready;
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext("2d")!;
  const styles = getComputedStyle(document.documentElement);
  // The app's own fonts, whose real names Next makes up.
  const family = (name: string) =>
    ["--font-" + name, "--font-tamil", "--font-malayalam"]
      .map((variable) => styles.getPropertyValue(variable))
      .filter(Boolean)
      .join(", ") + ", sans-serif";
  const font = (size: number, weight: number, name = "inter") => {
    context.font = `${weight} ${size}px ${family(name)}`;
  };
  const write = (text: string, x: number, y: number, color: string) => {
    context.fillStyle = color;
    context.fillText(text, x, y);
  };
  const box = (x: number, y: number, w: number, h: number, color: string) => {
    context.fillStyle = color;
    context.beginPath();
    context.roundRect(x, y, w, h, h / 2);
    context.fill();
  };
  const fits = (line: string) =>
    context.measureText(line).width <= WIDTH - EDGE * 2;

  context.fillStyle = "#0f1222";
  context.fillRect(0, 0, WIDTH, HEIGHT);
  context.fillStyle = "#f59e0b";
  context.fillRect(0, 0, WIDTH, 14);

  font(40, 700, "sora");
  write("WeCode", EDGE, 120, "#fbbf24");
  font(32, 500);
  write(`${card.kind} · ${card.language}`, EDGE, 215, "#c3c8da");
  font(72, 700, "sora");
  let y = 310;
  for (const line of wrap(card.title, fits, 2)) {
    write(line, EDGE, y, "#ffffff");
    y += 84;
  }

  y += 100;
  font(150, 700, "sora");
  const overall = card.score.overall?.toFixed(1) ?? "–";
  write(overall, EDGE, y, "#fbbf24");
  const after = EDGE + context.measureText(overall).width + 20;
  font(48, 500);
  write("/ 5", after, y, "#c3c8da");

  y += 85;
  for (const [key, label] of SKILLS) {
    const value = card.score.rubric[key];
    font(32, 500);
    write(label, EDGE, y, "#ffffff");
    context.textAlign = "right";
    write(
      value === null ? "Not reached" : `${value} / 5`,
      WIDTH - EDGE,
      y,
      "#c3c8da",
    );
    context.textAlign = "left";
    box(EDGE, y + 18, WIDTH - EDGE * 2, 16, "#23294a");
    if (value)
      box(EDGE, y + 18, ((WIDTH - EDGE * 2) * value) / 5, 16, "#f59e0b");
    y += 88;
  }

  font(34, 500);
  y += 15;
  for (const line of wrap(card.words ?? "", fits, 3)) {
    write(line, EDGE, y, "#c3c8da");
    y += 52;
  }
  font(30, 500);
  write(
    "Learn DSA by talking · wecode.devadarsh.xyz",
    EDGE,
    HEIGHT - 60,
    "#9aa1bd",
  );

  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("No picture"))),
      "image/png",
    ),
  );
}

/** Opens the share menu on a phone, and saves the picture on a computer. */
export async function shareScoreCard(
  picture: Blob,
): Promise<"shared" | "saved"> {
  const file = new File([picture], "wecode-score.png", { type: "image/png" });
  const phone = matchMedia("(pointer: coarse)").matches;
  if (phone && navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file] });
    return "shared";
  }
  const url = URL.createObjectURL(picture);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return "saved";
}
