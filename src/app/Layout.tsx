import { Menu, Plus, Search } from 'lucide-react';
import { lazy, Suspense, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { NavLink, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { BackupReminder } from '@/features/backup/BackupReminder';
import { Agenda } from '@/features/rail/Agenda';
import { MonthCalendar } from '@/features/rail/MonthCalendar';
import { WeekChart } from '@/features/rail/WeekChart';
import { QuickAdd } from '@/features/tasks/QuickAdd';
import { TaskDetail } from '@/features/tasks/TaskDetail';
import { viewDefaults } from '@/features/tasks/ViewPage';
import type { View } from '@/features/tasks/views';
import { cn } from '@/lib/cn';
import { useMediaQuery, WIDE } from '@/lib/useMediaQuery';
import { useToday } from '@/lib/useToday';
import { useData } from './data';
import { PAGES, Sidebar } from './Sidebar';

const CommandPalette = lazy(() =>
  import('./CommandPalette').then((m) => ({ default: m.CommandPalette })),
);

type Dialog = 'add' | 'menu' | 'palette' | 'help' | null;

const SHORTCUTS = [
  ['N', 'sc_new'],
  ['/', 'sc_search'],
  ['J / K', 'sc_move'],
  ['X', 'sc_done'],
  ['E', 'sc_edit'],
  ['Enter', 'sc_open'],
  ['Delete', 'sc_delete'],
  ['⌘/Ctrl + K', 'sc_palette'],
  ['?', 'sc_help'],
] as const;

/** The view behind the current path, so the add dialog inherits its project or date. */
function viewOf(path: string): View {
  const [, first, id = ''] = path.split('/');
  if (first === 'today' || first === 'upcoming') return { type: first };
  if (first === 'project' || first === 'tag' || first === 'day') return { type: first, id };
  return { type: 'inbox' };
}

export function Layout() {
  const { t } = useTranslation();
  const data = useData();
  const [dialog, setDialog] = useState<Dialog>(null);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const today = useToday();
  const close = () => setDialog(null);
  const wide = useMediaQuery(WIDE);
  const [params] = useSearchParams();
  const inspecting =
    params.has('task') && data.tasks.some((x) => x.id === params.get('task') && !x.deletedAt);

  const newTask = () => {
    const input = document.querySelector<HTMLInputElement>('[data-quick-add]');
    if (input && matchMedia('(min-width: 768px)').matches)
      requestAnimationFrame(() => input.focus());
    else setDialog('add');
  };

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setDialog((d) => (d === 'palette' ? null : 'palette'));
        return;
      }
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (target.closest('input, textarea, select, [role="dialog"]')) return;

      const key = event.key.toLowerCase();
      if (key === 'n') newTask();
      else if (key === '/') {
        navigate('/search');
        requestAnimationFrame(() =>
          document.querySelector<HTMLInputElement>('[data-search]')?.focus(),
        );
      } else if (key === '?') setDialog('help');
      else if (key === 'j' || key === 'k') {
        const rows = [...document.querySelectorAll<HTMLElement>('[data-task-row]')];
        const at = rows.indexOf(target.closest<HTMLElement>('[data-task-row]')!);
        const next = at < 0 ? 0 : at + (key === 'j' ? 1 : -1);
        rows[Math.max(0, Math.min(rows.length - 1, next))]?.focus();
      } else return;
      event.preventDefault();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <div className="mx-auto flex max-w-[92rem]">
      <aside className="glass sticky top-3 m-3 hidden h-[calc(100dvh-1.5rem)] flex w-64 shrink-0 overflow-y-auto rounded-3xl p-4 md:flex md:flex-col">
        <Sidebar />
        <div className="mt-auto space-y-2 pt-4">
          <Button variant="primary" className="min-h-11 w-full justify-between" onClick={newTask}>
            <span className="inline-flex items-center gap-2">
              <Plus size={18} />
              {t('addTask')}
            </span>
            <kbd className="text-xs opacity-80">N</kbd>
          </Button>
          <Button className="w-full justify-between" onClick={() => setDialog('palette')}>
            <span className="inline-flex items-center gap-2">
              <Search size={16} />
              {t('commands')}
            </span>
            <kbd className="text-xs text-muted">⌘K</kbd>
          </Button>
        </div>
      </aside>
      <main className="min-h-dvh min-w-0 flex-1 px-3 pt-3 pb-44 sm:px-4 md:px-8 md:pt-6 md:pb-20">
        <div className="mx-auto max-w-2xl xl:max-w-3xl">
          <BackupReminder />
          <Outlet />
          <p className="on-sky mt-8 hidden flex-wrap justify-center gap-x-5 gap-y-2 text-xs md:flex">
            {(
              [
                ['N', 'hintNew'],
                ['J K', 'hintMove'],
                ['X', 'hintDone'],
                ['Enter', 'hintDetails'],
              ] as const
            ).map(([key, label]) => (
              <span key={key} className="inline-flex items-center gap-1.5">
                <kbd className="rounded-md border border-white/40 bg-black/20 px-1.5 py-0.5">
                  {key}
                </kbd>
                {t(label)}
              </span>
            ))}
          </p>
        </div>
      </main>

      {wide && (
        <aside
          aria-label={t(inspecting ? 'taskDetails' : 'calendar')}
          className="sticky top-0 flex h-dvh w-[22.5rem] shrink-0 flex-col gap-3 overflow-y-auto p-3"
        >
          {inspecting ? (
            <TaskDetail docked />
          ) : (
            <>
              <MonthCalendar />
              <Agenda />
              <WeekChart />
            </>
          )}
        </aside>
      )}

      <Button
        variant="primary"
        onClick={() => setDialog('add')}
        aria-label={t('addTask')}
        className="fixed right-4 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-30 size-14 rounded-2xl shadow-xl shadow-accent/30 md:hidden"
      >
        <Plus size={24} />
      </Button>
      <nav
        aria-label={t('menu')}
        className="fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-30 glass grid grid-cols-4 rounded-2xl md:hidden"
      >
        {PAGES.slice(0, 3).map(({ to, key, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end
            className={({ isActive }) =>
              cn(
                'flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs text-muted',
                isActive && 'font-semibold text-accent',
              )
            }
          >
            <Icon size={20} />
            {t(key)}
          </NavLink>
        ))}
        <button
          type="button"
          onClick={() => setDialog('menu')}
          className="flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs text-muted"
        >
          <Menu size={20} />
          {t('menu')}
        </button>
      </nav>

      <Modal open={dialog === 'add'} onClose={close} title={t('addTask')}>
        <QuickAdd autoFocus defaults={viewDefaults(viewOf(pathname), today)} onAdded={close} />
      </Modal>
      <Modal open={dialog === 'menu'} onClose={close} title={t('menu')} layout="panel">
        <Sidebar onNavigate={close} />
      </Modal>
      <Modal open={dialog === 'help'} onClose={close} title={t('shortcuts')}>
        <dl className="space-y-2 text-sm">
          {SHORTCUTS.map(([keys, label]) => (
            <div key={label} className="flex justify-between gap-4">
              <dt>{t(label)}</dt>
              <dd>
                <kbd className="rounded-md border border-line px-2 py-0.5 text-xs">{keys}</kbd>
              </dd>
            </div>
          ))}
        </dl>
      </Modal>
      {dialog === 'palette' && (
        <Suspense>
          <CommandPalette
            open
            onClose={close}
            onNewTask={() => setDialog('add')}
            onHelp={() => setDialog('help')}
          />
        </Suspense>
      )}
      {!wide && <TaskDetail />}
    </div>
  );
}
