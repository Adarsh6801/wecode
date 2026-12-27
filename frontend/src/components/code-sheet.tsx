"use client";

import { useEffect, useRef, useState } from "react";
import { useCommands } from "@/commands/use-commands";
import { shrinkPhoto } from "@/lib/shrink-photo";
import type { VoiceSession } from "@/voice/voice-session";
import { VoiceLine } from "./voice-line";

type PhotoState = "idle" | "reading" | "read" | "empty" | "failed";

const PHOTO_MESSAGES: Record<PhotoState, string> = {
  idle: "",
  reading: "Reading your notebook…",
  read: "Check this matches your page, then ask the tutor.",
  empty: "No code found in that photo. Try again, closer and in good light.",
  failed: "That photo couldn’t be read. Try again, or type your code.",
};

/** Type code, or photograph it and correct what was read. */
export function CodeSheet({ session }: { session: VoiceSession }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [code, setCode] = useState("");
  const [photo, setPhoto] = useState<PhotoState>("idle");

  useEffect(() => dialog.current?.showModal(), []);
  useCommands(session, "code", (command) => {
    if (command.do === "close") dialog.current?.close();
    else if (command.do === "check_code" && code.trim() && photo !== "reading")
      void session.sendCode(code);
    else return;
    return {};
  });

  async function read(file: File) {
    setPhoto("reading");
    try {
      const found = await session.readPhoto(await shrinkPhoto(file));
      if (found.trim()) setCode(found);
      setPhoto(found.trim() ? "read" : "empty");
    } catch {
      setPhoto("failed");
    }
  }

  return (
    <dialog
      ref={dialog}
      aria-label="Your code"
      onClose={() => session.closeCode()}
      className="sheet"
    >
      <form
        className="flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          void session.sendCode(code);
        }}
      >
        <div className="flex items-center">
          <h2 className="grow font-display text-lg font-bold">Your code</h2>
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            className="min-h-11 px-2 text-sm text-soft"
          >
            Close
          </button>
        </div>
        <textarea
          aria-label="Python code"
          value={code}
          maxLength={4000}
          rows={10}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          placeholder={"def two_sum(nums, target):"}
          onChange={(event) => setCode(event.target.value)}
          className="resize-none overflow-auto rounded-2xl border border-line bg-ink p-3.5 font-mono text-[13px] leading-relaxed whitespace-pre"
        />
        {PHOTO_MESSAGES[photo] ? (
          <p role="status" className="min-h-4 text-xs text-amber-soft">
            {PHOTO_MESSAGES[photo]}
          </p>
        ) : (
          <VoiceLine voice={session} screen="code" />
        )}
        <div className="grid grid-cols-2 gap-2.5">
          <label
            className={`grid min-h-13 place-items-center rounded-2xl border border-line text-sm font-semibold focus-within:outline-2 focus-within:outline-amber-soft ${photo === "reading" ? "opacity-40" : "cursor-pointer"}`}
          >
            Photo of notebook
            <input
              type="file"
              accept="image/*"
              disabled={photo === "reading"}
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = ""; // lets the same photo be picked again
                if (file) void read(file);
              }}
            />
          </label>
          <button
            type="submit"
            disabled={!code.trim() || photo === "reading"}
            className="min-h-13 rounded-2xl bg-amber font-bold text-ink disabled:opacity-40"
          >
            Ask the tutor
          </button>
        </div>
      </form>
    </dialog>
  );
}
