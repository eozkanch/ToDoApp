import { addDays, format, isValid, parse } from 'date-fns';
import { enUS, tr } from 'date-fns/locale';

export const toDay = (date: Date) => format(date, 'yyyy-MM-dd');
export const fromDay = (day: string) => parse(day, 'yyyy-MM-dd', new Date());
export const isDay = (day: string) => /^\d{4}-\d{2}-\d{2}$/.test(day) && isValid(fromDay(day));
export const shiftDay = (day: string, amount: number) => toDay(addDays(fromDay(day), amount));

export function formatDay(day: string, lang: string, today: string) {
  const date = fromDay(day);
  const pattern = day.slice(0, 4) === today.slice(0, 4) ? 'd MMM EEE' : 'd MMM yyyy';
  return format(date, pattern, { locale: lang === 'tr' ? tr : enUS });
}
