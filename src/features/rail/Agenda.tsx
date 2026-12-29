import { format } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { useData } from '@/app/data';
import { PRIORITY_COLOR } from '@/features/tasks/TaskRow';
import { cn } from '@/lib/cn';
import { toDay } from '@/lib/date';
import { useNow } from '@/lib/useNow';

/** Today's timed tasks in order, with a line marking the current time. */
export function Agenda() {
  const { t } = useTranslation();
  const { tasks } = useData();
  const [, setParams] = useSearchParams();
  const now = useNow();
  const today = toDay(now);
  const clock = format(now, 'HH:mm');
  const list = tasks
    .filter((x) => !x.deletedAt && x.dueTime && x.dueDate === today)
    .sort((a, b) => a.dueTime!.localeCompare(b.dueTime!));
  const at = list.findIndex((x) => x.dueTime! > clock);
  const split = at < 0 ? list.length : at;

  const nowLine = (
    <li key="now" className="flex items-center gap-2 py-1 text-xs font-semibold text-accent">
      <span className="w-11 tabular-nums">{clock}</span>
      <span className="size-2 rounded-full bg-accent" />
      <span className="h-px flex-1 bg-accent" />
    </li>
  );
  const rows = list.map((task) => (
    <li key={task.id}>
      <button
        type="button"
        onClick={() =>
          setParams((p) => {
            p.set('task', task.id);
            return p;
          })
        }
        className="flex w-full items-center gap-2 rounded-lg py-1.5 text-left text-sm hover:bg-line/60"
      >
        <span className="w-11 shrink-0 text-muted tabular-nums">{task.dueTime}</span>
        <span
          className={cn(
            'size-3 shrink-0 rounded-full border-2',
            PRIORITY_COLOR[task.priority],
            task.completedAt && 'border-accent bg-accent',
          )}
        />
        <span className={cn('truncate', task.completedAt && 'text-muted line-through')}>
          {task.title}
        </span>
      </button>
    </li>
  ));

  return (
    <section className="glass shrink-0 rounded-3xl p-4">
      <h2 className="font-display mb-2 pl-1 text-lg font-semibold">{t('dayArc')}</h2>
      {list.length === 0 ? (
        <p className="pl-1 text-sm text-muted">{t('agendaEmpty')}</p>
      ) : (
        <ol className="pl-1">
          {rows.slice(0, split)}
          {nowLine}
          {rows.slice(split)}
        </ol>
      )}
    </section>
  );
}
