export type Phase = 'dawn' | 'day' | 'dusk' | 'night';

export function phaseOf(hour: number): Phase {
  if (hour >= 5 && hour < 9) return 'dawn';
  if (hour >= 9 && hour < 17) return 'day';
  if (hour >= 17 && hour < 20) return 'dusk';
  return 'night';
}

export const greetingOf = (hour: number) =>
  hour < 5 || hour >= 22
    ? 'greet_night'
    : hour < 11
      ? 'greet_morning'
      : hour < 18
        ? 'greet_day'
        : 'greet_evening';

/** The arc runs from 06:00 to midnight; earlier and later times sit at its ends. */
export function arcPoint(minutes: number) {
  const t = Math.min(1, Math.max(0, (minutes - 360) / 1080));
  const x = 4 + t * 92;
  // Matches the SVG curve: height 0 at the top of the arc, 100 at the horizon.
  const u = x / 100;
  return { x, y: 100 * (2 * u - 1) ** 2 };
}

export const minutesOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
