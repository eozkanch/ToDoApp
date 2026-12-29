import { Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { useData } from '@/app/data';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import type { Priority, Task } from '@/db/db';
import { addTask, byPosition, ensureTag, reopenTask, type TaskPatch, updateTask } from '@/db/repo';
import { cn } from '@/lib/cn';
import { run } from '@/lib/run';
import { complete, remove } from './actions';

export function TaskDetail({ docked }: { docked?: boolean }) {
  const { t } = useTranslation();
  const { tasks } = useData();
  const [params, setParams] = useSearchParams();
  const task = tasks.find((x) => x.id === params.get('task') && !x.deletedAt);
  const close = () =>
    setParams((p) => {
      p.delete('task');
      return p;
    });

  if (docked) {
    if (!task) return null;
    return (
      <section
        aria-label={t('taskDetails')}
        className="glass min-h-0 flex-1 overflow-y-auto rounded-3xl p-5"
        onKeyDown={(e) => e.key === 'Escape' && close()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold">{t('taskDetails')}</h2>
          <Button variant="ghost" onClick={close} aria-label={t('close')}>
            <X size={18} />
          </Button>
        </div>
        <Form key={task.id} task={task} onDelete={close} />
      </section>
    );
  }

  return (
    <Modal open={Boolean(task)} onClose={close} title={t('taskDetails')} layout="panel">
      {task && <Form key={task.id} task={task} onDelete={close} />}
    </Modal>
  );
}

// Text fields are uncontrolled and saved on every change, so closing never loses input.
function Form({ task, onDelete }: { task: Task; onDelete: () => void }) {
  const { t } = useTranslation();
  const { tasks, projects, tags } = useData();
  const [tagName, setTagName] = useState('');
  const [subtaskTitle, setSubtaskTitle] = useState('');
  const save = (patch: TaskPatch) => void run(() => updateTask(task.id, patch));
  const subtasks = tasks.filter((x) => x.parentId === task.id && !x.deletedAt).sort(byPosition);

  return (
    <div className="space-y-4 text-sm">
      <label className="block">
        <span className="mb-1 block text-muted">{t('title')}</span>
        <textarea
          className="field resize-none"
          rows={2}
          maxLength={2000}
          defaultValue={task.title}
          onChange={(e) => e.target.value.trim() && save({ title: e.target.value.trim() })}
        />
      </label>
      <label className="block">
        <span className="mb-1 block text-muted">{t('note')}</span>
        <textarea
          className="field"
          rows={4}
          maxLength={20000}
          placeholder={t('notePlaceholder')}
          defaultValue={task.note}
          onChange={(e) => save({ note: e.target.value || undefined })}
        />
      </label>

      <fieldset>
        <legend className="mb-1 text-muted">{t('priority')}</legend>
        <div className="grid grid-cols-4 gap-1">
          {([1, 2, 3, 4] as Priority[]).map((p) => (
            <Button
              key={p}
              aria-pressed={task.priority === p}
              variant={task.priority === p ? 'primary' : 'outline'}
              onClick={() => save({ priority: p })}
            >
              {t(`p${p}`)}
            </Button>
          ))}
        </div>
      </fieldset>

      <div className="grid grid-cols-2 gap-2">
        <label className="min-w-0">
          <span className="mb-1 block text-muted">{t('date')}</span>
          <input
            type="date"
            className="field"
            value={task.dueDate ?? ''}
            onChange={(e) =>
              save(
                e.target.value
                  ? { dueDate: e.target.value }
                  : { dueDate: undefined, dueTime: undefined },
              )
            }
          />
        </label>
        <label className="min-w-0">
          <span className="mb-1 block text-muted">{t('time')}</span>
          <input
            type="time"
            className="field"
            disabled={!task.dueDate}
            value={task.dueTime ?? ''}
            onChange={(e) => save({ dueTime: e.target.value || undefined })}
          />
        </label>
      </div>

      {!task.parentId && (
        <label className="block">
          <span className="mb-1 block text-muted">{t('project')}</span>
          <select
            className="field"
            value={task.projectId ?? ''}
            onChange={(e) => save({ projectId: e.target.value || undefined })}
          >
            <option value="">{t('inbox')}</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
      )}

      <fieldset>
        <legend className="mb-1 text-muted">{t('tags')}</legend>
        <div className="flex flex-wrap gap-1">
          {tags.map((tag) => {
            const on = task.tagIds.includes(tag.id);
            return (
              <button
                key={tag.id}
                type="button"
                aria-pressed={on}
                onClick={() =>
                  save({
                    tagIds: on ? task.tagIds.filter((x) => x !== tag.id) : [...task.tagIds, tag.id],
                  })
                }
                className={cn(
                  'rounded-full border border-line px-3 py-1 text-xs',
                  on && 'border-accent bg-accent text-on-accent',
                )}
              >
                @{tag.name}
              </button>
            );
          })}
        </div>
        <form
          className="mt-2"
          onSubmit={(e) => {
            e.preventDefault();
            const name = tagName.trim().replace(/^@/, '');
            if (!name) return;
            setTagName('');
            void run(async () => {
              const id = await ensureTag(name);
              await updateTask(task.id, { tagIds: [...new Set([...task.tagIds, id])] });
            });
          }}
        >
          <input
            className="field"
            placeholder={t('newTag')}
            aria-label={t('newTag')}
            maxLength={200}
            value={tagName}
            onChange={(e) => setTagName(e.target.value)}
          />
        </form>
      </fieldset>

      {!task.parentId && (
        <fieldset>
          <legend className="mb-1 text-muted">{t('subtasks')}</legend>
          <ul>
            {subtasks.map((sub) => (
              <li key={sub.id}>
                <label className="flex min-h-9 items-center gap-2">
                  <input
                    type="checkbox"
                    className="size-4 accent-accent"
                    checked={Boolean(sub.completedAt)}
                    onChange={() =>
                      void (sub.completedAt ? run(() => reopenTask(sub.id)) : complete(sub.id))
                    }
                  />
                  <span className={cn(sub.completedAt && 'text-muted line-through')}>
                    {sub.title}
                  </span>
                </label>
              </li>
            ))}
          </ul>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!subtaskTitle.trim()) return;
              setSubtaskTitle('');
              void run(() =>
                addTask({ title: subtaskTitle, parentId: task.id, projectId: task.projectId }),
              );
            }}
          >
            <input
              className="field"
              placeholder={t('addSubtask')}
              aria-label={t('addSubtask')}
              maxLength={500}
              value={subtaskTitle}
              onChange={(e) => setSubtaskTitle(e.target.value)}
            />
          </form>
        </fieldset>
      )}

      <Button
        variant="danger"
        className="w-full"
        onClick={() => {
          onDelete();
          void remove(task.id);
        }}
      >
        <Trash2 size={16} />
        {t('delete')}
      </Button>
    </div>
  );
}
