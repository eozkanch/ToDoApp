import { addDays, addMonths, format, startOfMonth, startOfWeek } from 'date-fns';
import { enUS, tr } from 'date-fns/locale';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { NavLink } from 'react-router';
import { useData } from '@/app/data';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/cn';
import { toDay } from '@/lib/date';
import { useToday } from '@/lib/useToday';

export function MonthCalendar() {
  const { t, i18n } = useTranslation();
  const { tasks } = useData();
  const today = useToday();
  const [offset, setOffset] = useState(0);
  const locale = i18n.language === 'tr' ? tr : enUS;
  const month = addMonths(startOfMonth(new Date()), offset);
  const first = startOfWeek(month, { weekStartsOn: 1 });
  const days = Array.from({ length: 42 }, (_, i) => addDays(first, i));
  const busy = new Set(
    tasks.filter((x) => !x.deletedAt && !x.completedAt && x.dueDate).map((x) => x.dueDate),
  );

  return (
    <section aria-label={t('calendar')} className="glass shrink-0 rounded-3xl p-4">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="font-display pl-1 text-lg font-semibold first-letter:uppercase">
          {format(month, 'LLLL yyyy', { locale })}
        </h2>
        <div className="flex">
          <Button
            variant="ghost"
            className="px-2"
            aria-label={t('prevMonth')}
            onClick={() => setOffset(offset - 1)}
          >
            <ChevronLeft size={16} />
          </Button>
          <Button
            variant="ghost"
            className="px-2"
            aria-label={t('nextMonth')}
            onClick={() => setOffset(offset + 1)}
          >
            <ChevronRight size={16} />
          </Button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-y-0.5 text-center">
        {days.slice(0, 7).map((day) => (
          <span key={day.getDay()} aria-hidden className="pb-1 text-xs text-muted">
            {format(day, 'EEEEEE', { locale })}
          </span>
        ))}
        {days.map((date) => {
          const day = toDay(date);
          return (
            <NavLink
              key={day}
              to={`/day/${day}`}
              aria-label={format(date, 'd MMMM yyyy', { locale })}
              className={({ isActive }) =>
                cn(
                  'relative mx-auto grid size-9 place-items-center rounded-full text-sm tabular-nums hover:bg-line',
                  date.getMonth() !== month.getMonth() && 'text-muted',
                  day === today && 'font-bold ring-2 ring-accent',
                  isActive && 'bg-accent text-on-accent hover:bg-accent',
                )
              }
            >
              {date.getDate()}
              {busy.has(day) && (
                <span aria-hidden className="absolute bottom-1 size-1 rounded-full bg-current" />
              )}
            </NavLink>
          );
        })}
      </div>
    </section>
  );
}
