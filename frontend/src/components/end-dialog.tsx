"use client";

import { useEffect, useRef } from "react";

/** Asks before a session is lost to a stray tap. */
export function EndDialog({
  canFinish,
  onFinish,
  onLeave,
  onClose,
}: {
  /** False while the tutor is busy and can't wrap up. */
  canFinish: boolean;
  onFinish(): void;
  onLeave(): void;
  onClose(): void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => dialog.current?.showModal(), []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="end-title"
      onClose={onClose}
      className="mx-auto mt-auto mb-0 w-full max-w-md rounded-t-3xl bg-panel p-5 text-white backdrop:bg-black/60"
    >
      <h2 id="end-title" className="mb-4 font-display text-lg font-bold">
        End this session?
      </h2>
      <div className="flex flex-col gap-2.5">
        <button
          type="button"
          disabled={!canFinish}
          onClick={() => {
            dialog.current?.close();
            onFinish();
          }}
          className="min-h-13 rounded-2xl bg-amber font-bold text-ink disabled:opacity-40"
        >
          Finish and hear a summary
        </button>
        <button
          type="button"
          onClick={onLeave}
          className="min-h-13 rounded-2xl border border-line font-semibold"
        >
          Leave now
        </button>
        <button
          type="button"
          onClick={() => dialog.current?.close()}
          className="min-h-11 text-soft"
        >
          Keep going
        </button>
      </div>
    </dialog>
  );
}
