import { useSyncExternalStore } from 'react';
import { useNow } from '@/lib/useNow';

/** "auto" follows the clock; the others freeze the sky at that time of day. */
export const SKY_MODES = { auto: null, dawn: 420, day: 780, dusk: 1110, night: 1380 } as const;
export type SkyMode = keyof typeof SKY_MODES;

const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

function read(): SkyMode {
  const stored = localStorage.getItem('sky');
  return stored && Object.hasOwn(SKY_MODES, stored) ? (stored as SkyMode) : 'auto';
}

export function setSkyMode(mode: SkyMode) {
  localStorage.setItem('sky', mode);
  for (const listener of listeners) listener();
}

export const useSkyMode = () => useSyncExternalStore(subscribe, read);

export function useSkyMinutes() {
  const mode = useSkyMode();
  const now = useNow();
  return SKY_MODES[mode] ?? now.getHours() * 60 + now.getMinutes();
}
