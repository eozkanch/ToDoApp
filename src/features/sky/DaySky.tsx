import { format } from 'date-fns';
import { enUS, tr } from 'date-fns/locale';
import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { useData } from '@/app/data';
import { cn } from '@/lib/cn';
import { toDay } from '@/lib/date';
import { useNow } from '@/lib/useNow';
import { arcPoint, greetingOf, minutesOf, phaseOf } from './phase';
import { useSkyMinutes } from './skyTime';

/** The day drawn as a sky: the sun is now, the dots are today's timed tasks. */
export function DaySky({ title }: { title: string }) {
  const { t, i18n } = useTranslation();
  const { tasks } = useData();
  const [, setParams] = useSearchParams();
  const now = useNow();
  const today = toDay(now);
  const hour = now.getHours();
  const minutes = hour * 60 + now.getMinutes();
  // The sun or moon follows the sky being shown, which may be a chosen time of day.
  const skyMinutes = useSkyMinutes();
  const phase = phaseOf(Math.floor(skyMinutes / 60));
  const sun = arcPoint(skyMinutes);

  const live = tasks.filter((x) => !x.deletedAt);
  const open = live.filter((x) => !x.completedAt && x.dueDate && x.dueDate <= today);
  const done = live.filter((x) => x.completedAt && toDay(new Date(x.completedAt)) === today);
  const timed = live.filter(
    (x) => x.dueTime && x.dueDate === today && (!x.completedAt || done.includes(x)),
  );
  const next = timed
    .filter((x) => !x.completedAt && minutesOf(x.dueTime!) >= minutes)
    .sort((a, b) => a.dueTime!.localeCompare(b.dueTime!))[0];
  const total = open.length + done.length;

  const status = next
    ? t('nextUp', { time: next.dueTime, title: next.title })
    : total === 0
      ? t('dayFree')
      : open.length === 0
        ? t('dayDone')
        : t('progress', { done: done.length, total });

  return (
    <section
      className={cn('sky relative overflow-hidden rounded-[2rem] text-white', `sky-${phase}`)}
    >
      <div className="relative px-6 pt-5 sm:px-8 sm:pt-8">
        <p className="text-sm text-white/90">{t(greetingOf(hour))}</p>
        <h1 className="font-display mt-1 text-[2rem] leading-tight font-bold tracking-tight sm:text-6xl">
          {title}
        </h1>
        <p className="text-sm text-white/90 sm:mt-2 sm:text-base">
          {format(now, 'd MMMM EEEE', { locale: i18n.language === 'tr' ? tr : enUS })}
        </p>
      </div>

      <fieldset
        aria-label={t('dayArc')}
        className="relative mx-4 mt-3 h-16 sm:mx-6 sm:mt-6 sm:h-28"
      >
        <svg
          aria-hidden
          className="absolute inset-0 size-full overflow-visible"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          <path
            d="M0 100 Q50 -100 100 100"
            fill="none"
            stroke="white"
            strokeOpacity="0.45"
            strokeWidth="1.5"
            strokeDasharray="2 6"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        {/* The one entrance: the sun rises along the arc to the current time. */}
        <motion.span
          aria-hidden
          className={cn(
            'absolute -mt-4 -ml-4 size-8 rounded-full',
            phase === 'night'
              ? 'shadow-[inset_-9px_-4px_0_0_#eef1ff] drop-shadow-[0_0_14px_rgba(226,232,255,0.9)]'
              : 'bg-sun shadow-[0_0_36px_12px_rgba(255,190,80,0.55)]',
          )}
          initial={{ '--p': 0 }}
          animate={{ '--p': 1 }}
          transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
          style={{
            left: `calc(4% + (${sun.x}% - 4%) * var(--p))`,
            top: `calc(${arcPoint(360).y}% + (${sun.y - arcPoint(360).y}%) * var(--p))`,
          }}
        />

        {timed.map((task) => {
          const point = arcPoint(minutesOf(task.dueTime!));
          return (
            <button
              key={task.id}
              type="button"
              aria-label={t('atTime', { time: task.dueTime, title: task.title })}
              title={`${task.dueTime} ${task.title}`}
              onClick={() =>
                setParams((p) => {
                  p.set('task', task.id);
                  return p;
                })
              }
              className="absolute -mt-3 -ml-3 grid size-6 place-items-center rounded-full"
              style={{ left: `${point.x}%`, top: `${point.y}%` }}
            >
              <span
                className={cn(
                  'size-3.5 rounded-full border-2 border-white transition',
                  task.completedAt ? 'bg-white' : 'bg-black/30',
                )}
              />
            </button>
          );
        })}
      </fieldset>
      <div aria-hidden className="relative mx-6 hidden h-6 text-xs text-white/85 md:block">
        {[9, 12, 15, 18, 21].map((h) => (
          <span
            key={h}
            className="absolute top-1 -translate-x-1/2 tabular-nums"
            style={{ left: `${arcPoint(h * 60).x}%` }}
          >
            {String(h).padStart(2, '0')}:00
          </span>
        ))}
      </div>

      <div className="relative flex items-center gap-4 border-t border-white/30 px-6 pt-3 pb-9 sm:px-8">
        <p className="min-w-0 flex-1 truncate text-sm font-medium">{status}</p>
        {total > 0 && (
          <span aria-hidden className="h-1.5 w-24 overflow-hidden rounded-full bg-white/25">
            <span
              className="block h-full rounded-full bg-white transition-[width] duration-500"
              style={{ width: `${(done.length / total) * 100}%` }}
            />
          </span>
        )}
      </div>
    </section>
  );
}
