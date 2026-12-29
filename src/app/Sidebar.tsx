import { CalendarDays, CircleCheck, Inbox, Plus, Search, Settings, Sun, Tag } from 'lucide-react';
import { motion } from 'motion/react';
import { type ReactNode, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { NavLink, useNavigate } from 'react-router';
import { Button } from '@/components/ui/button';
import { ensureProject } from '@/db/repo';
import { selectTasks, type View } from '@/features/tasks/views';
import { cn } from '@/lib/cn';
import { run } from '@/lib/run';
import { useToday } from '@/lib/useToday';
import { useData } from './data';

export const PAGES = [
  { to: '/', key: 'inbox', icon: Inbox },
  { to: '/today', key: 'today', icon: Sun },
  { to: '/upcoming', key: 'upcoming', icon: CalendarDays },
  { to: '/completed', key: 'completed', icon: CircleCheck },
  { to: '/search', key: 'search', icon: Search },
  { to: '/settings', key: 'settings', icon: Settings },
] as const;

function Item({
  to,
  icon,
  count,
  onClick,
  marker,
  children,
}: {
  marker: string;
  to: string;
  icon: ReactNode;
  count?: number;
  onClick?: () => void;
  children: ReactNode;
}) {
  return (
    <NavLink
      to={to}
      end
      onClick={onClick}
      className={({ isActive }) =>
        cn(
          'relative isolate flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm',
          isActive ? 'font-semibold text-on-accent' : 'hover:bg-line/70',
        )
      }
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <motion.span
              layoutId={marker}
              className="absolute inset-0 -z-10 rounded-xl bg-accent"
              transition={{ type: 'spring', stiffness: 500, damping: 40 }}
            />
          )}
          {icon}
          <span className="min-w-0 flex-1 truncate">{children}</span>
          {count ? <span className="text-xs tabular-nums">{count}</span> : null}
        </>
      )}
    </NavLink>
  );
}

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { t } = useTranslation();
  const data = useData();
  const today = useToday();
  const navigate = useNavigate();
  const marker = useId();
  const [adding, setAdding] = useState(false);
  const count = (view: View) => selectTasks(data.tasks, view, today, data).length;

  async function create(name: string) {
    setAdding(false);
    if (!name.trim()) return;
    const id = await run(() => ensureProject(name));
    if (id) {
      onNavigate?.();
      navigate(`/project/${id}`);
    }
  }

  return (
    <nav aria-label={t('menu')} className="space-y-0.5">
      <p className="font-display mb-6 flex items-center gap-2 px-2 text-2xl font-bold">
        <img src="/icon.svg" alt="" className="size-8 rounded-lg" />
        ToDo
      </p>
      {PAGES.map(({ to, key, icon: Icon }) => (
        <Item
          marker={marker}
          key={to}
          to={to}
          onClick={onNavigate}
          icon={<Icon size={18} />}
          count={key === 'inbox' || key === 'today' ? count({ type: key }) : undefined}
        >
          {t(key)}
        </Item>
      ))}

      <div className="flex items-center justify-between pt-5 pb-1 pl-3">
        <h2 className="text-xs font-semibold text-muted">{t('projects')}</h2>
        <Button variant="ghost" onClick={() => setAdding(true)} aria-label={t('newProject')}>
          <Plus size={16} />
        </Button>
      </div>
      {data.projects.map((p) => (
        <Item
          marker={marker}
          key={p.id}
          to={`/project/${p.id}`}
          onClick={onNavigate}
          count={count({ type: 'project', id: p.id })}
          icon={<span className="mx-1 size-2.5 rounded-full" style={{ background: p.color }} />}
        >
          {p.name}
        </Item>
      ))}
      {adding && (
        <input
          // biome-ignore lint/a11y/noAutofocus: the user just asked for a new project
          autoFocus
          className="field"
          placeholder={t('projectName')}
          aria-label={t('projectName')}
          maxLength={200}
          onBlur={(e) => void create(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') e.currentTarget.value = '';
            if (e.key === 'Enter' || e.key === 'Escape') e.currentTarget.blur();
          }}
        />
      )}

      {data.tags.length > 0 && (
        <>
          <h2 className="pt-5 pb-2 pl-3 text-xs font-semibold text-muted">{t('tags')}</h2>
          {data.tags.map((tag) => (
            <Item
              marker={marker}
              key={tag.id}
              to={`/tag/${tag.id}`}
              onClick={onNavigate}
              icon={<Tag size={16} />}
            >
              {tag.name}
            </Item>
          ))}
        </>
      )}
    </nav>
  );
}
