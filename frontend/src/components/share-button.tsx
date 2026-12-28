"use client";

import { useEffect, useState } from "react";
import {
  drawScoreCard,
  shareScoreCard,
  type CardContent,
} from "@/lib/score-card";

/** Shares the score as a picture. */
export function ShareButton(card: CardContent) {
  const [picture, setPicture] = useState<Blob>();
  const [saved, setSaved] = useState(false);
  const content = JSON.stringify(card);

  // Drawn ahead of the tap: phones only open the share menu right after one.
  useEffect(() => {
    let left = false;
    drawScoreCard(JSON.parse(content) as CardContent).then(
      (drawn) => !left && setPicture(drawn),
      () => undefined,
    );
    return () => {
      left = true;
    };
  }, [content]);

  return (
    <button
      type="button"
      disabled={!picture}
      onClick={() =>
        picture &&
        shareScoreCard(picture).then(
          (how) => setSaved(how === "saved"),
          () => undefined, // closing the share menu is not a failure
        )
      }
      className="min-h-13 rounded-[14px] border border-edge bg-white px-2 text-sm font-semibold disabled:opacity-50"
    >
      {saved ? "Saved as a picture" : "Share my score"}
    </button>
  );
}
