import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { useData } from '@/app/data';
import { Button } from '@/components/ui/button';
import { Confirm } from '@/components/ui/modal';
import { deleteProject, deleteTag, type NewTask, renameProject } from '@/db/repo';
import { DaySky } from '@/features/sky/DaySky';
import { formatDay, isDay, shiftDay } from '@/lib/date';
import { run } from '@/lib/run';
import { useToday } from '@/lib/useToday';
import { QuickAdd } from './QuickAdd';
import { TaskList } from './TaskList';
import { selectTasks, type View } from './views';

export function viewDefaults(view: View, today: string): Partial<NewTask> {
  if (view.type === 'today') return { dueDate: today };
  if (view.type === 'upcoming') return { dueDate: shiftDay(today, 1) };
  if (view.type === 'project') return { projectId: view.id };
  if (view.type === 'tag') return { tagIds: [view.id] };
  if (view.type === 'day') return { dueDate: view.id };
  return {};
}

export function ViewPage({ type }: { type: View['type'] }) {
  const { t, i18n } = useTranslation();
  const data = useData();
  const today = useToday();
  const navigate = useNavigate();
  const { id = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const [confirming, setConfirming] = useState(false);
  const query = params.get('q') ?? '';
  const view = { type, id, query } as View;
  const tasks = selectTasks(data.tasks, view, today, data);

  const project = type === 'project' ? data.projects.find((p) => p.id === id) : undefined;
  const tag = type === 'tag' ? data.tags.find((x) => x.id === id) : undefined;
  if (
    (type === 'project' && !project) ||
    (type === 'tag' && !tag) ||
    (type === 'day' && !isDay(id))
  ) {
    return <p className="on-sky">{t('notFound')}</p>;
  }

  const hero = type === 'inbox' || type === 'today';
  const canAdd = type !== 'completed' && type !== 'search';
  const heading =
    type === 'day'
      ? formatDay(id, i18n.language, today)
      : (project?.name ?? (tag ? `@${tag.name}` : t(type as 'inbox')));

  return (
    <>
      {hero ? (
        <DaySky title={heading} />
      ) : (
        <header className="on-sky mb-6 flex items-center justify-between gap-3">
          <h1 className="min-w-0 flex-1 font-display text-4xl font-bold tracking-tight sm:text-5xl">
            {project ? (
              <input
                key={project.id}
                className="w-full rounded-md bg-transparent"
                aria-label={t('renameProject')}
                defaultValue={project.name}
                maxLength={200}
                onBlur={(e) => {
                  if (!e.target.value.trim()) e.target.value = project.name;
                  void run(() => renameProject(project.id, e.target.value));
                }}
                onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
              />
            ) : (
              heading
            )}
          </h1>
          {(project || tag) && (
            <Button
              variant="ghost"
              className="text-white hover:bg-white/15 hover:text-white"
              onClick={() => setConfirming(true)}
              aria-label={t(project ? 'deleteProject' : 'deleteTag')}
            >
              <Trash2 size={16} />
            </Button>
          )}
        </header>
      )}

      {type === 'search' && (
        <input
          data-search
          type="search"
          // biome-ignore lint/a11y/noAutofocus: the page exists to type a query
          autoFocus
          className="field glass mb-4 rounded-2xl py-3"
          placeholder={t('searchHint')}
          aria-label={t('search')}
          value={query}
          onChange={(e) => setParams({ q: e.target.value }, { replace: true })}
        />
      )}

      {canAdd && (
        // On the sky views the input straddles the horizon.
        <div className={hero ? 'relative z-10 -mt-6 px-3 sm:px-6' : undefined}>
          <QuickAdd key={`add-${type}-${id}`} defaults={viewDefaults(view, today)} />
        </div>
      )}

      {tasks.length === 0 ? (
        (type !== 'search' || query) && (
          <div className="glass rounded-3xl px-6 py-10 text-center">
            <svg aria-hidden viewBox="0 0 120 60" className="mx-auto mb-4 w-28 text-muted">
              <path d="M4 52h112" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              <path d="M36 52a24 24 0 0 1 48 0" fill="var(--sun)" />
              <path
                d="M60 14V6M30 26l-6-6M90 26l6-6"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
            <p className="text-muted">{t(`empty_${type}`)}</p>
          </div>
        )
      ) : type === 'upcoming' ? (
        [...Map.groupBy(tasks, (x) => x.dueDate!)].map(([day, list]) => (
          <section key={day} className="mb-5">
            <h2 className="on-sky font-display mb-2 text-xl font-semibold">
              {formatDay(day, i18n.language, today)}
            </h2>
            <TaskList tasks={list} />
          </section>
        ))
      ) : (
        <TaskList
          key={`list-${type}-${id}`}
          tasks={tasks}
          sortable={['inbox', 'today', 'project', 'tag', 'day'].includes(type)}
        />
      )}

      <Confirm
        open={confirming}
        onClose={() => setConfirming(false)}
        title={t(project ? 'deleteProject' : 'deleteTag')}
        text={t(project ? 'deleteProjectText' : 'deleteTagText')}
        onConfirm={() => {
          navigate('/');
          void run(() => (project ? deleteProject(id) : deleteTag(id)));
        }}
      />
    </>
  );
}
