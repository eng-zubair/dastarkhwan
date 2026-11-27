/** Finds the first duration in a step ("simmer for 20-25 minutes") and returns it in seconds. */
export function findDuration(step: string): number | null {
  const m = step.match(
    /(\d+(?:\.\d+)?)(?:\s*(?:-|–|to)\s*(\d+(?:\.\d+)?))?\s*(hours?|hrs?|minutes?|mins?|seconds?|secs?)\b/i,
  );
  if (!m) return null;
  const value = Number(m[2] ?? m[1]);
  const unit = m[3].toLowerCase();
  const seconds = unit.startsWith("h") ? value * 3600 : unit.startsWith("s") ? value : value * 60;
  return seconds > 0 && seconds <= 12 * 3600 ? Math.round(seconds) : null;
}

export function formatClock(total: number) {
  const s = Math.max(0, Math.ceil(total));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = String(m).padStart(h ? 2 : 1, "0");
  const ss = String(sec).padStart(2, "0");
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

/** "1 min 30 sec", "45 min", "1 h 20 min". Seconds are dropped once a timer runs an hour or more. */
export function formatDuration(total: number) {
  const s = Math.max(0, Math.round(total));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h) return m ? `${h} h ${m} min` : `${h} h`;
  if (m) return sec ? `${m} min ${sec} sec` : `${m} min`;
  return `${sec} sec`;
}
