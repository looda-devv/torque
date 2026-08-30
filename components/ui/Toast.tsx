"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { IconAlert, IconCheck, IconX } from "./Icons";

type ToastTone = "success" | "error" | "info";
type Toast = { id: number; tone: ToastTone; message: string };

type ToastApi = {
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
};

const ToastContext = createContext<ToastApi | null>(null);

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside <ToastProvider>");
  return ctx;
}

let nextId = 1;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const dismiss = useCallback((id: number) => {
    setToasts((all) => all.filter((t) => t.id !== id));
  }, []);

  const push = useCallback((tone: ToastTone, message: string) => {
    const id = nextId++;
    setToasts((all) => [...all, { id, tone, message }]);
  }, []);

  const api = useMemo<ToastApi>(
    () => ({
      success: (m) => push("success", m),
      error: (m) => push("error", m),
      info: (m) => push("info", m),
    }),
    [push]
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        className="pointer-events-none fixed bottom-4 right-4 z-[100] flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2"
        role="status"
        aria-live="polite"
      >
        {toasts.map((t) => (
          <ToastCard key={t.id} toast={t} onDismiss={() => dismiss(t.id)} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

const tones: Record<ToastTone, { ring: string; icon: React.ReactNode; bar: string }> = {
  success: {
    ring: "border-signal/40 shadow-glow-signal",
    bar: "bg-signal",
    icon: <IconCheck className="h-4 w-4 text-signal" />,
  },
  error: {
    ring: "border-alert/40 shadow-glow-alert",
    bar: "bg-alert",
    icon: <IconAlert className="h-4 w-4 text-alert" />,
  },
  info: {
    ring: "border-flux/40 shadow-glow-flux",
    bar: "bg-flux",
    icon: <IconAlert className="h-4 w-4 text-flux" />,
  },
};

function ToastCard({ toast, onDismiss }: { toast: Toast; onDismiss: () => void }) {
  const [leaving, setLeaving] = useState(false);
  const tone = tones[toast.tone];

  // onDismiss is an inline arrow from the provider's map, so its identity
  // changes whenever any toast is added or removed. Depending on it directly
  // restarted every visible toast's dismissal timer each time a new one
  // arrived, so a burst of toasts would all hang around. Key on the id.
  const onDismissRef = useRef(onDismiss);
  useEffect(() => {
    onDismissRef.current = onDismiss;
  });

  useEffect(() => {
    const close = setTimeout(() => setLeaving(true), 4200);
    const remove = setTimeout(() => onDismissRef.current(), 4500);
    return () => {
      clearTimeout(close);
      clearTimeout(remove);
    };
  }, [toast.id]);

  return (
    <div
      className={`pointer-events-auto relative overflow-hidden rounded-xl border bg-overlay/95 px-4 py-3 pr-10 text-sm backdrop-blur-xl transition-all duration-300 ${tone.ring} ${
        leaving ? "translate-x-4 opacity-0" : "animate-slide-left"
      }`}
    >
      <div className="flex items-start gap-2.5">
        <span className="mt-0.5 shrink-0">{tone.icon}</span>
        <span className="text-fg">{toast.message}</span>
      </div>
      <button
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="absolute right-2 top-2.5 rounded p-1 text-fg-faint transition-colors hover:text-fg"
      >
        <IconX className="h-3.5 w-3.5" />
      </button>
      {/* Countdown bar so the auto-dismiss isn't a surprise. */}
      <span
        className={`absolute bottom-0 left-0 h-0.5 w-full origin-left ${tone.bar}`}
        style={{ animation: "toast-countdown 4.2s linear forwards" }}
      />
    </div>
  );
}
