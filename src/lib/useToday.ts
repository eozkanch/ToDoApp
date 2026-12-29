import { useEffect, useState } from 'react';
import { toDay } from './date';

/** Today's date, refreshed when the day changes or the tab becomes visible again. */
export function useToday() {
  const [today, setToday] = useState(() => toDay(new Date()));
  useEffect(() => {
    const update = () => setToday(toDay(new Date()));
    const timer = setInterval(update, 30_000);
    document.addEventListener('visibilitychange', update);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', update);
    };
  }, []);
  return today;
}
