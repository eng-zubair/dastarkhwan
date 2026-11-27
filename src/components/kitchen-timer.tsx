"use client";

import { useEffect, useRef, useState } from "react";
import { formatClock } from "@/lib/timer";

export type TimerState = {
  label: string;
  total: number;
  /** epoch ms when the timer will finish, or null while paused */
  endsAt: number | null;
  /** seconds left, kept while paused */
  remaining: number;
};

export function startTimer(label: string, seconds: number): TimerState {
  return { label, total: seconds, endsAt: Date.now() + seconds * 1000, remaining: seconds };
}

function beep() {
  try {
    const ctx = new AudioContext();
    [0, 0.35, 0.7].forEach((offset) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.25, ctx.currentTime + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + offset + 0.3);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + offset);
      osc.stop(ctx.currentTime + offset + 0.3);
    });
  } catch {
    // audio unavailable
  }
  navigator.vibrate?.([300, 150, 300]);
}

/** Re-renders every half second while the timer runs and fires `onDone` once when it reaches zero. */
export function useCountdown(timer: TimerState | null, onDone: () => void) {
  const [now, setNow] = useState(() => Date.now());
  const doneRef = useRef(onDone);
  useEffect(() => {
    doneRef.current = onDone;
  });

  useEffect(() => {
    if (!timer?.endsAt) return;
    const endsAt = timer.endsAt;
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (t >= endsAt) {
        clearInterval(id);
        beep();
        doneRef.current();
      }
    }, 500);
    return () => clearInterval(id);
  }, [timer?.endsAt]);

  if (!timer) return null;
  return timer.endsAt ? Math.max(0, (timer.endsAt - now) / 1000) : timer.remaining;
}

export function TimerPill({
  timer,
  left,
  onToggle,
  onClear,
}: {
  timer: TimerState;
  left: number;
  onToggle: () => void;
  onClear: () => void;
}) {
  const done = left <= 0;
  const pct = 100 - (left / timer.total) * 100;
  return (
    <div
      className={`flex items-center gap-3 rounded-full border px-4 py-2 shadow-lg backdrop-blur ${
        done ? "animate-pulse border-brand bg-brand-fill text-on-brand" : "border-line bg-surface/95"
      }`}
      role="timer"
      aria-live={done ? "assertive" : "off"}
    >
      <span className="relative grid size-8 place-items-center">
        <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90" aria-hidden>
          <circle cx="18" cy="18" r="15" fill="none" stroke="currentColor" strokeOpacity=".15" strokeWidth="3" />
          <circle
            cx="18"
            cy="18"
            r="15"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeDasharray={`${(pct * 94.25) / 100} 94.25`}
            strokeLinecap="round"
          />
        </svg>
      </span>
      <span className="flex flex-col leading-tight">
        <span className="font-mono text-lg font-semibold tabular-nums">{done ? "Done!" : formatClock(left)}</span>
        <span className={`max-w-40 truncate text-xs ${done ? "text-white/80" : "text-muted"}`}>{timer.label}</span>
      </span>
      {!done && (
        <button type="button" onClick={onToggle} className="rounded-full px-2 py-1 text-sm font-semibold hover:bg-surface-2">
          {timer.endsAt ? "Pause" : "Resume"}
        </button>
      )}
      <button
        type="button"
        onClick={onClear}
        className={`rounded-full px-2 py-1 text-sm font-semibold ${done ? "hover:bg-white/20" : "text-muted hover:bg-surface-2"}`}
      >
        {done ? "OK" : "Stop"}
      </button>
    </div>
  );
}

export function toggleTimer(t: TimerState, left: number): TimerState {
  return t.endsAt
    ? { ...t, endsAt: null, remaining: left }
    : { ...t, endsAt: Date.now() + t.remaining * 1000 };
}
