import type { Project, Tag, Task } from '@/db/db';
import { byPosition } from '@/db/repo';

export type View =
  | { type: 'inbox' }
  | { type: 'today' }
  | { type: 'upcoming' }
  | { type: 'completed' }
  | { type: 'project'; id: string }
  | { type: 'tag'; id: string }
  | { type: 'day'; id: string }
  | { type: 'search'; query: string };

export function selectTasks(
  tasks: Task[],
  view: View,
  today: string,
  lookup: { projects: Project[]; tags: Tag[] },
): Task[] {
  const live = tasks.filter((t) => !t.deletedAt);
  if (view.type === 'completed') {
    return live.filter((t) => t.completedAt).sort((a, b) => b.completedAt! - a.completedAt!);
  }
  if (view.type === 'search') {
    const q = view.query.trim().toLocaleLowerCase();
    if (!q) return [];
    const names = new Map([...lookup.projects, ...lookup.tags].map((x) => [x.id, x.name]));
    return live
      .filter((t) =>
        [
          t.title,
          t.note ?? '',
          ...[t.projectId ?? '', ...t.tagIds].map((id) => names.get(id) ?? ''),
        ]
          .join('\n')
          .toLocaleLowerCase()
          .includes(q),
      )
      .sort(byPosition);
  }

  const open = live.filter((t) => !t.completedAt);
  switch (view.type) {
    case 'inbox':
      return open.filter((t) => !t.projectId).sort(byPosition);
    case 'project':
      return open.filter((t) => t.projectId === view.id).sort(byPosition);
    case 'tag':
      return open.filter((t) => t.tagIds.includes(view.id)).sort(byPosition);
    case 'today':
      return open.filter((t) => t.dueDate && t.dueDate <= today).sort(byPosition);
    case 'day':
      return open.filter((t) => t.dueDate === view.id).sort(byPosition);
    case 'upcoming':
      return open
        .filter((t) => t.dueDate && t.dueDate > today)
        .sort(
          (a, b) =>
            a.dueDate!.localeCompare(b.dueDate!) ||
            (a.dueTime ?? '99').localeCompare(b.dueTime ?? '99') ||
            byPosition(a, b),
        );
  }
}

/** Parents followed by their subtasks; a subtask whose parent is not listed stays top level. */
export function nest(list: Task[]): { task: Task; child: boolean }[] {
  const ids = new Set(list.map((t) => t.id));
  const children = Map.groupBy(
    list.filter((t) => t.parentId && ids.has(t.parentId)),
    (t) => t.parentId!,
  );
  return list
    .filter((t) => !t.parentId || !ids.has(t.parentId))
    .flatMap((task) => [
      { task, child: Boolean(task.parentId) },
      ...(children.get(task.id) ?? []).map((c) => ({ task: c, child: true })),
    ]);
}
