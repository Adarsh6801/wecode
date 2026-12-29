"use client";

import { useEffect, useState } from "react";
import { api, type LessonNotes } from "@/lib/api";
import { notesMessage, whatsappUrl } from "@/lib/notes";

/** What to remember from the lesson, to keep or send to someone. */
export function NotesCard({
  sessionId,
  title,
  overall,
}: {
  sessionId: string;
  title: string;
  overall: number | null;
}) {
  const [notes, setNotes] = useState<LessonNotes>();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let left = false;
    // An extra: if it fails, the summary simply goes without it.
    api.notes(sessionId).then(
      (loaded) => !left && setNotes(loaded),
      () => undefined,
    );
    return () => {
      left = true;
    };
  }, [sessionId]);

  if (!notes) return null;
  const message = notesMessage(title, overall, notes);
  return (
    <section
      aria-labelledby="notes-title"
      className="rounded-2xl border border-hair bg-white p-3.5"
    >
      <h2 id="notes-title" className="text-xs font-semibold text-[#0f766e]">
        Notes to keep
      </h2>
      <dl lang={notes.language} className="mt-1.5 flex flex-col gap-2 text-sm">
        {notes.parts.map(({ heading, text, english }) => (
          <div key={heading}>
            <dt className="font-semibold">{heading}</dt>
            <dd className="leading-normal">
              {text}
              {english && (
                <span lang="en" className="block text-xs text-slate">
                  {english}
                </span>
              )}
            </dd>
          </div>
        ))}
      </dl>
      <div className="mt-3 grid grid-cols-2 gap-2.5">
        <a
          href={whatsappUrl(message)}
          target="_blank"
          rel="noopener noreferrer"
          className="grid min-h-11 place-items-center rounded-xl bg-[#0f766e] px-2 text-center text-sm font-semibold text-white"
        >
          Send on WhatsApp
        </a>
        <button
          type="button"
          onClick={() =>
            navigator.clipboard.writeText(message).then(
              () => setCopied(true),
              () => undefined,
            )
          }
          className="min-h-11 rounded-xl border border-edge px-2 text-sm font-semibold"
        >
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
    </section>
  );
}
