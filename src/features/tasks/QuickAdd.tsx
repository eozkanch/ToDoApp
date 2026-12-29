import { Plus, X } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data';
import { Button } from '@/components/ui/button';
import { addTask, ensureProject, ensureTag, type NewTask } from '@/db/repo';
import { formatDay } from '@/lib/date';
import { run } from '@/lib/run';
import { useToday } from '@/lib/useToday';
import { parseQuickAdd } from './parser';

/** `defaults` come from the current view; typed tokens override them. */
export function QuickAdd({
  defaults = {},
  autoFocus,
  onAdded,
}: {
  defaults?: Partial<NewTask>;
  autoFocus?: boolean;
  onAdded?: () => void;
}) {
  const { t, i18n } = useTranslation();
  const { tags } = useData();
  const today = useToday();
  const [text, setText] = useState('');
  const [dismissed, setDismissed] = useState<ReadonlySet<string>>(new Set());
  const parsed = parseQuickAdd(text, new Date(), dismissed);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!parsed.title) return;
    const before = { text, dismissed };
    // Clear at once so the next task can be typed; restore if saving fails.
    setText('');
    setDismissed(new Set());
    const id = await run(async () => {
      const tagIds = await Promise.all(parsed.tagNames.map(ensureTag));
      return addTask({
        ...defaults,
        title: parsed.title,
        priority: parsed.priority ?? defaults.priority,
        dueDate: parsed.dueDate ?? defaults.dueDate,
        dueTime: parsed.dueTime,
        projectId: parsed.projectName
          ? await ensureProject(parsed.projectName)
          : defaults.projectId,
        tagIds: [...new Set([...(defaults.tagIds ?? []), ...tagIds])],
      });
    });
    if (!id) {
      setText(before.text);
      setDismissed(before.dismissed);
      return;
    }
    navigator.storage?.persist?.().catch(() => {});
    onAdded?.();
  }

  const label = (kind: string, value: string) => {
    if (kind === 'date') return formatDay(value, i18n.language, today);
    if (kind === 'priority') return t(`p${value}` as 'p1');
    if (kind === 'project') return `# ${value}`;
    if (kind === 'tag') {
      const known = tags.find((x) => x.name.toLocaleLowerCase() === value.toLocaleLowerCase());
      return `@ ${known?.name ?? value}`;
    }
    return value;
  };

  return (
    <form onSubmit={submit} className="mb-4">
      <div className="glass flex gap-2 rounded-2xl p-2 focus-within:border-accent focus-within:ring-4 focus-within:ring-white/30">
        <input
          data-quick-add
          // biome-ignore lint/a11y/noAutofocus: opened on request in a dialog
          autoFocus={autoFocus}
          className="min-w-0 flex-1 bg-transparent px-3 py-2 text-base text-text placeholder:text-muted focus:outline-none focus-visible:outline-none"
          value={text}
          maxLength={500}
          onChange={(e) => setText(e.target.value)}
          placeholder={t('quickAdd')}
          aria-label={t('addTask')}
          enterKeyHint="done"
          autoComplete="off"
        />
        <Button
          type="submit"
          variant="primary"
          className="size-11 shrink-0 rounded-xl px-0"
          disabled={!parsed.title}
          aria-label={t('add')}
        >
          <Plus size={18} />
        </Button>
      </div>
      {parsed.tokens.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-2">
          {parsed.tokens.map((token) => (
            <li key={token.key}>
              <button
                type="button"
                className="inline-flex items-center gap-1 rounded-full bg-accent px-3 py-1 text-xs font-medium text-on-accent"
                onClick={() => setDismissed(new Set([...dismissed, token.key]))}
                aria-label={t('removeToken', { value: token.raw })}
              >
                {label(token.kind, token.value)}
                <X size={12} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}
