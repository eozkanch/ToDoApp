export type Rgb = [number, number, number];

export interface Sky {
  top: Rgb;
  mid: Rgb;
  low: Rgb;
  hill: Rgb;
  cloud: Rgb;
  /** 0–1 strengths. */
  stars: number;
  aurora: number;
}

const rgb = (hex: string) =>
  [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255) as Rgb;

const sky = (colors: string[], stars: number, aurora: number): Sky => {
  const [top, mid, low, hill, cloud] = colors.map(rgb) as [Rgb, Rgb, Rgb, Rgb, Rgb];
  return { top, mid, low, hill, cloud, stars, aurora };
};

// Dark enough everywhere for white text to stay readable.
const night = sky(['#070a20', '#171b4a', '#33286a', '#0a0b22', '#4a4f8f'], 1, 1);
const dawn = sky(['#2b2468', '#7d3f86', '#c2554f', '#2a1740', '#f2a58c'], 0.25, 0);
const day = sky(['#16357f', '#2560bd', '#1b7fae', '#0d3152', '#d9ecff'], 0, 0);
const dusk = sky(['#1f1956', '#6d2f75', '#b8463f', '#1f0f36', '#ff9d7a'], 0.3, 0.15);

/** Hour of day → sky. Colors are blended between neighbouring stops. */
const STOPS: [number, Sky][] = [
  [0, night],
  [5, night],
  [7, dawn],
  [9.5, day],
  [16, day],
  [18.5, dusk],
  [21, night],
  [24, night],
];

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mixRgb = (a: Rgb, b: Rgb, t: number) => a.map((v, i) => mix(v, b[i]!, t)) as Rgb;

export function skyAt(minutes: number): Sky {
  const hour = minutes / 60;
  const next = STOPS.findIndex(([h]) => h > hour);
  const [fromHour, a] = STOPS[next <= 0 ? STOPS.length - 2 : next - 1]!;
  const [toHour, b] = STOPS[next <= 0 ? STOPS.length - 1 : next]!;
  const t = (hour - fromHour) / (toHour - fromHour);
  return {
    top: mixRgb(a.top, b.top, t),
    mid: mixRgb(a.mid, b.mid, t),
    low: mixRgb(a.low, b.low, t),
    hill: mixRgb(a.hill, b.hill, t),
    cloud: mixRgb(a.cloud, b.cloud, t),
    stars: mix(a.stars, b.stars, t),
    aurora: mix(a.aurora, b.aurora, t),
  };
}

export const css = (color: Rgb) => `rgb(${color.map((v) => Math.round(v * 255)).join(' ')})`;
