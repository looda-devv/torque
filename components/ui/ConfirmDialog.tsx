"use client";

import { useState } from "react";
import Modal from "./Modal";
import { ErrorNote } from "./Feedback";

/**
 * Destructive-action confirmation. Runs `onConfirm`, keeps the dialog open and
 * shows the message if it rejects, so a failed delete is never silent.
 */
export default function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  body,
  confirmLabel = "Delete",
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  title: string;
  body: string;
  confirmLabel?: string;
}) {
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");

  async function run() {
    setWorking(true);
    setError("");
    try {
      await onConfirm();
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not complete that action.");
    } finally {
      setWorking(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={title} size="sm">
      <p className="text-sm leading-relaxed text-fg-dim">{body}</p>
      {error && (
        <div className="mt-4">
          <ErrorNote message={error} />
        </div>
      )}
      <div className="mt-6 flex justify-end gap-2">
        <button className="btn-secondary btn-sm" onClick={onClose} disabled={working}>
          Cancel
        </button>
        <button className="btn-danger btn-sm" onClick={run} disabled={working}>
          {working ? "Working…" : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
