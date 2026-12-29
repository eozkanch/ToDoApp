import { format, subDays } from 'date-fns';
import { enUS, tr } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data';
import { toDay } from '@/lib/date';
import { useNow } from '@/lib/useNow';

/** Tasks finished on each of the last seven days. */
export function WeekChart() {
  const { t, i18n } = useTranslation();
  const { tasks } = useData();
  const now = useNow();
  const locale = i18n.language === 'tr' ? tr : enUS;
  const finished = tasks
    .filter((x) => x.completedAt && !x.deletedAt)
    .map((x) => toDay(new Date(x.completedAt!)));
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = subDays(now, 6 - i);
    return { date, count: finished.filter((d) => d === toDay(date)).length };
  });
  const total = days.reduce((sum, d) => sum + d.count, 0);
  const max = Math.max(1, ...days.map((d) => d.count));

  return (
    <section className="glass shrink-0 rounded-3xl p-4">
      <div className="flex items-baseline justify-between pl-1">
        <h2 className="font-display text-lg font-semibold">{t('week')}</h2>
        <p className="text-sm text-muted">{t('weekTotal', { total })}</p>
      </div>
      <ul className="mt-3 flex h-24 items-end gap-2">
        {days.map(({ date, count }) => (
          <li key={date.getDay()} className="flex h-full flex-1 flex-col justify-end gap-1">
            <span className="sr-only">
              {format(date, 'EEEE', { locale })}: {count}
            </span>
            <span
              aria-hidden
              className="rounded-full bg-gradient-to-t from-white/35 to-white transition-[height] duration-500"
              style={{ height: `${Math.max(6, (count / max) * 72)}px`, opacity: count ? 1 : 0.3 }}
            />
            <span aria-hidden className="text-center text-xs text-muted">
              {format(date, 'EEEEEE', { locale })}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
