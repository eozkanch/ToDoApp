import { Command } from 'cmdk';
import { Keyboard, Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router';
import { Modal } from '@/components/ui/modal';
import { useData } from './data';
import { PAGES } from './Sidebar';

const item =
  'flex min-h-10 cursor-pointer items-center gap-3 rounded-lg px-3 text-sm data-[selected=true]:bg-line';
const groupStyle =
  '[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-2 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:text-muted';

export function CommandPalette({
  open,
  onClose,
  onNewTask,
  onHelp,
}: {
  open: boolean;
  onClose: () => void;
  onNewTask: () => void;
  onHelp: () => void;
}) {
  const { t } = useTranslation();
  const { tasks, projects } = useData();
  const navigate = useNavigate();
  const [, setParams] = useSearchParams();
  const pick = (action: () => void) => () => {
    onClose();
    action();
  };

  return (
    <Modal open={open} onClose={onClose} title={t('commands')} hideHeader>
      <Command label={t('commands')}>
        <Command.Input className="field mb-2" placeholder={t('commandPlaceholder')} />
        <Command.List className="max-h-[55vh] overflow-y-auto">
          <Command.Empty className="p-4 text-center text-sm text-muted">
            {t('empty_search')}
          </Command.Empty>
          <Command.Group heading={t('goTo')} className={groupStyle}>
            <Command.Item className={item} onSelect={pick(onNewTask)}>
              <Plus size={18} />
              {t('addTask')}
            </Command.Item>
            {PAGES.map(({ to, key, icon: Icon }) => (
              <Command.Item key={to} className={item} onSelect={pick(() => navigate(to))}>
                <Icon size={18} />
                {t(key)}
              </Command.Item>
            ))}
            {projects.map((p) => (
              <Command.Item
                key={p.id}
                value={`${p.name} ${p.id}`}
                className={item}
                onSelect={pick(() => navigate(`/project/${p.id}`))}
              >
                <span className="mx-1 size-2.5 rounded-full" style={{ background: p.color }} />
                {p.name}
              </Command.Item>
            ))}
            <Command.Item className={item} onSelect={pick(onHelp)}>
              <Keyboard size={18} />
              {t('shortcuts')}
            </Command.Item>
          </Command.Group>
          <Command.Group heading={t('tasks')} className={groupStyle}>
            {tasks
              .filter((x) => !x.deletedAt && !x.completedAt)
              .map((task) => (
                <Command.Item
                  key={task.id}
                  value={`${task.title} ${task.id}`}
                  className={item}
                  onSelect={pick(() =>
                    setParams((p) => {
                      p.set('task', task.id);
                      return p;
                    }),
                  )}
                >
                  <span className="truncate">{task.title}</span>
                </Command.Item>
              ))}
          </Command.Group>
        </Command.List>
      </Command>
    </Modal>
  );
}
