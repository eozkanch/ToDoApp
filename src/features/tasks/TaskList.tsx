import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { type Ref, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Task } from '@/db/db';
import { moveTask } from '@/db/repo';
import { run } from '@/lib/run';
import { TaskRow } from './TaskRow';
import { nest } from './views';

interface Group {
  task: Task;
  child: boolean;
  subtasks: Task[];
}

function group(list: Task[]): Group[] {
  const groups: Group[] = [];
  for (const { task, child } of nest(list)) {
    const last = groups.at(-1);
    if (child && last && last.task.id === task.parentId) last.subtasks.push(task);
    else groups.push({ task, child, subtasks: [] });
  }
  return groups;
}

function Item({
  task,
  child,
  subtasks,
  sortable,
  ref,
}: Group & { sortable: boolean; ref?: Ref<HTMLLIElement> }) {
  const { t } = useTranslation();
  const s = useSortable({ id: task.id, disabled: !sortable });
  return (
    <li
      ref={(node) => {
        s.setNodeRef(node);
        // AnimatePresence measures a leaving row through this ref.
        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
      }}
      style={{ transform: CSS.Translate.toString(s.transform), transition: s.transition }}
      className={s.isDragging ? 'relative z-10 space-y-2 opacity-80' : 'space-y-2'}
    >
      {/* Leaves to the right when finished or deleted. */}
      <motion.div
        className="space-y-2"
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, x: 48, transition: { duration: 0.22 } }}
      >
        <TaskRow
          task={task}
          child={child}
          handle={
            sortable && (
              <button
                type="button"
                ref={s.setActivatorNodeRef}
                {...s.attributes}
                {...s.listeners}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  s.listeners?.onPointerDown?.(e);
                }}
                aria-label={`${t('drag')}: ${task.title}`}
                className="grid h-7 w-5 shrink-0 cursor-grab touch-none place-items-center text-muted md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100"
              >
                <GripVertical size={16} />
              </button>
            )
          }
        />
        {subtasks.map((sub) => (
          <TaskRow key={sub.id} task={sub} child />
        ))}
      </motion.div>
    </li>
  );
}

export function TaskList({ tasks, sortable = false }: { tasks: Task[]; sortable?: boolean }) {
  // Holds the new order until the database reports it back, so rows do not jump.
  const [list, setList] = useState(tasks);
  useEffect(() => setList(tasks), [tasks]);
  const groups = group(list);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function onDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    const top = groups.map((g) => g.task);
    const from = top.findIndex((x) => x.id === active.id);
    const to = top.findIndex((x) => x.id === over.id);
    const ordered = arrayMove(top, from, to);
    setList(arrayMove(groups, from, to).flatMap((g) => [g.task, ...g.subtasks]));
    void run(() => moveTask(ordered, String(active.id)));
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={groups.map((g) => g.task.id)} strategy={verticalListSortingStrategy}>
        <ul className="space-y-2">
          <AnimatePresence initial={false} mode="popLayout">
            {groups.map((g) => (
              <Item key={g.task.id} {...g} sortable={sortable} />
            ))}
          </AnimatePresence>
        </ul>
      </SortableContext>
    </DndContext>
  );
}
