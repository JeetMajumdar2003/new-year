export type CountdownView =
  | { phase: "counting"; target: Date; remainingMs: number }
  | { phase: "arrived"; celebrationYear: number };

/** True when local calendar date is January 1 (whole day). */
export function isNewYearsDay(now: Date): boolean {
  return now.getMonth() === 0 && now.getDate() === 1;
}

/**
 * Next January 1 at 00:00:00 in local time, strictly after `now`.
 * Used when building the countdown (not shown on New Year's Day itself).
 */
export function getNextJanuaryFirstMidnight(now: Date): Date {
  const y = now.getFullYear();
  const thisJan1 = new Date(y, 0, 1, 0, 0, 0, 0);
  if (now.getTime() < thisJan1.getTime()) {
    return thisJan1;
  }
  return new Date(y + 1, 0, 1, 0, 0, 0, 0);
}

export function getCountdownView(now: Date): CountdownView {
  if (isNewYearsDay(now)) {
    return { phase: "arrived", celebrationYear: now.getFullYear() };
  }
  const target = getNextJanuaryFirstMidnight(now);
  const remainingMs = Math.max(0, target.getTime() - now.getTime());
  return { phase: "counting", target, remainingMs };
}

export type TimeParts = {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
};

export function splitRemainingMs(remainingMs: number): TimeParts {
  const totalSeconds = Math.floor(remainingMs / 1000);
  const days = Math.floor(totalSeconds / 86_400);
  const hours = Math.floor((totalSeconds % 86_400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds };
}

export function formatPart(n: number): string {
  return n.toString().padStart(2, "0");
}

/** Spoken-friendly summary for aria-label on the timer. */
export function ariaCountdownLabel(parts: TimeParts): string {
  const { days, hours, minutes, seconds } = parts;
  const segments: string[] = [];
  if (days !== 0) segments.push(`${days} day${days === 1 ? "" : "s"}`);
  segments.push(`${hours} hour${hours === 1 ? "" : "s"}`);
  segments.push(`${minutes} minute${minutes === 1 ? "" : "s"}`);
  segments.push(`${seconds} second${seconds === 1 ? "" : "s"}`);
  return `Time remaining: ${segments.join(", ")}`;
}
