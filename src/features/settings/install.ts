import { useSyncExternalStore } from 'react';

interface InstallEvent extends Event {
  prompt(): Promise<void>;
}

let event: InstallEvent | null = null;
const listeners = new Set<() => void>();
const emit = () => {
  for (const listener of listeners) listener();
};

// Fires once, often before the settings page is mounted, so capture it at module load.
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  event = e as InstallEvent;
  emit();
});

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export function useInstallPrompt() {
  const current = useSyncExternalStore(subscribe, () => event);
  if (!current) return null;
  return async () => {
    await current.prompt();
    event = null;
    emit();
  };
}
