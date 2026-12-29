import { CalendarArrowUp, Check, ChevronRight, Clock, ListTree, Trash2 } from 'lucide-react';
import { motion, useDragControls } from 'motion/react';
import { type KeyboardEvent, type ReactNode, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { useData } from '@/app/data';
import type { Task } from '@/db/db';
import { reopenTask, updateTask } from '@/db/repo';
import { burst } from '@/lib/burst';
import { cn } from '@/lib/cn';
import { formatDay } from '@/lib/date';
import { run } from '@/lib/run';
import { useToday } from '@/lib/useToday';
import { complete, postpone, remove } from './actions';

// Rows are always on dark glass, so one light shade works in both themes.
export const PRIORITY_COLOR = {
  1: 'border-red-300 bg-red-400/25',
  2: 'border-orange-300 bg-orange-400/25',
  3: 'border-sky-300 bg-sky-400/25',
  4: 'border-muted/70',
};
const PRIORITY_GLOW = {
  1: 'bg-red-300 shadow-[0_0_16px_2px_rgb(252_165_165/0.8)]',
  2: 'bg-orange-300 shadow-[0_0_16px_2px_rgb(253_186_116/0.8)]',
  3: 'bg-sky-300 shadow-[0_0_16px_2px_rgb(125_211_252/0.8)]',
  4: '',
};
const PILL = 'inline-flex items-center gap-1 rounded-full bg-line/70 px-2 py-0.5';

/** Keeps keyboard users in the list when the focused row is about to disappear. */
function focusNeighbour(row: HTMLElement) {
  const rows = [...document.querySelectorAll<HTMLElement>('[data-task-row]')];
  const i = rows.indexOf(row);
  (rows[i + 1] ?? rows[i - 1])?.focus();
}

export function TaskRow({
  task,
  child,
  handle,
}: {
  task: Task;
  child?: boolean;
  handle?: ReactNode;
}) {
  const { t, i18n } = useTranslation();
  const { tasks, projects, tags } = useData();
  const today = useToday();
  const [, setParams] = useSearchParams();
  const [editing, setEditing] = useState(false);
  const row = useRef<HTMLDivElement>(null);
  const swipe = useDragControls();
  const done = Boolean(task.completedAt);

  const project = projects.find((p) => p.id === task.projectId);
  const subtasks = tasks.filter((x) => x.parentId === task.id && !x.deletedAt);

  const open = () =>
    setParams((p) => {
      p.set('task', task.id);
      return p;
    });
  const toggle = () => {
    if (done) return void run(() => reopenTask(task.id));
    const mark = row.current?.querySelector('[role="checkbox"]');
    if (mark) burst(mark);
    void complete(task.id);
  };

  function save(title: string) {
    setEditing(false);
    if (title.trim() && title.trim() !== task.title) {
      void run(() => updateTask(task.id, { title: title.trim() }));
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget || event.metaKey || event.ctrlKey || event.altKey)
      return;
    const key = event.key.toLowerCase();
    if (key === 'enter') open();
    else if (key === 'e') setEditing(true);
    else if (key === 'x') {
      focusNeighbour(event.currentTarget);
      toggle();
    } else if (key === 'delete' || key === 'backspace') {
      focusNeighbour(event.currentTarget);
      void remove(task.id);
    } else return;
    event.preventDefault();
  }

  return (
    <div className={cn('relative', child && 'ml-9')}>
      <motion.div
        ref={row}
        data-task-row={task.id}
        tabIndex={0}
        onKeyDown={onKeyDown}
        drag={done ? false : 'x'}
        dragControls={swipe}
        dragListener={false}
        dragSnapToOrigin
        dragDirectionLock
        dragElastic={0.5}
        dragConstraints={{ left: 0, right: 0 }}
        onPointerDown={(e) => {
          // Swiping is for touch only; a mouse drag should select text.
          if (e.pointerType === 'touch') swipe.start(e);
        }}
        onDragEnd={(_, info) => {
          if (info.offset.x > 90) toggle();
          else if (info.offset.x < -90) void postpone(task);
        }}
        className="group relative flex touch-pan-y items-start gap-2 glass rounded-2xl px-2 py-3 ring-white/60 transition hover:-translate-y-px hover:ring-1 focus-visible:ring-2"
      >
        {!done && task.priority < 4 && (
          <span
            aria-hidden
            className={cn(
              'absolute inset-y-4 -left-px w-[3px] rounded-full',
              PRIORITY_GLOW[task.priority],
            )}
          />
        )}
        {handle}
        {/* biome-ignore lint/a11y/useSemanticElements: a 28px hit area around a priority-coloured circle */}
        <button
          type="button"
          role="checkbox"
          aria-checked={done}
          aria-label={t(done ? 'reopen' : 'complete', { title: task.title })}
          onClick={toggle}
          className="grid size-7 shrink-0 place-items-center"
        >
          <span
            className={cn(
              'grid size-5.5 place-items-center rounded-full border-2 transition group-hover:scale-110',
              PRIORITY_COLOR[task.priority],
              done && 'border-accent bg-accent text-on-accent',
            )}
          >
            {done && <Check size={12} strokeWidth={3} />}
          </span>
        </button>

        <div className="min-w-0 flex-1 pt-0.5">
          {editing ? (
            <input
              // biome-ignore lint/a11y/noAutofocus: the user just asked to edit
              autoFocus
              className="field py-0.5"
              aria-label={t('title')}
              defaultValue={task.title}
              maxLength={2000}
              onBlur={(e) => save(e.currentTarget.value)}
              onKeyDown={(e) => {
                if (e.key !== 'Enter' && e.key !== 'Escape') return;
                if (e.key === 'Escape') e.currentTarget.value = task.title;
                e.currentTarget.blur();
                requestAnimationFrame(() => row.current?.focus());
              }}
            />
          ) : (
            <button
              type="button"
              tabIndex={-1}
              onClick={() => setEditing(true)}
              className={cn(
                'block w-full text-left text-[1.0625rem] font-medium break-words',
                done && 'text-muted line-through',
              )}
            >
              {task.title}
            </button>
          )}
          <div className="mt-1.5 flex flex-wrap gap-1.5 text-xs text-muted empty:hidden">
            {task.priority < 4 && <span className={PILL}>{t(`p${task.priority}` as 'p1')}</span>}
            {task.dueDate && (
              <span
                className={cn(
                  PILL,
                  !done && task.dueDate < today && 'bg-red-950/50 font-medium text-danger',
                )}
              >
                <Clock size={12} />
                {!done && task.dueDate < today && `${t('overdue')}, `}
                {formatDay(task.dueDate, i18n.language, today)} {task.dueTime}
              </span>
            )}
            {project && (
              <span className={PILL}>
                <span className="size-2 rounded-full" style={{ background: project.color }} />
                {project.name}
              </span>
            )}
            {task.tagIds.map((id) => (
              <span key={id} className={PILL}>
                @{tags.find((x) => x.id === id)?.name}
              </span>
            ))}
            {subtasks.length > 0 && (
              <span className={PILL}>
                <ListTree size={12} />
                {subtasks.filter((x) => x.completedAt).length}/{subtasks.length}
              </span>
            )}
          </div>
        </div>

        {!done && !editing && (
          <div className="hidden shrink-0 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 md:flex">
            <button
              type="button"
              onClick={() => void postpone(task)}
              aria-label={`${t('postpone')}: ${task.title}`}
              title={t('postpone')}
              className="grid size-7 place-items-center rounded-md text-muted hover:bg-line hover:text-text"
            >
              <CalendarArrowUp size={16} />
            </button>
            <button
              type="button"
              onClick={() => void remove(task.id)}
              aria-label={`${t('delete')}: ${task.title}`}
              title={t('delete')}
              className="grid size-7 place-items-center rounded-md text-muted hover:bg-danger/10 hover:text-danger"
            >
              <Trash2 size={16} />
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={open}
          aria-label={`${t('details')}: ${task.title}`}
          className="grid size-7 shrink-0 place-items-center rounded-md text-muted hover:text-text"
        >
          <ChevronRight size={18} />
        </button>
      </motion.div>
    </div>
  );
}
