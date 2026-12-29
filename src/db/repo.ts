/** The only module that writes to storage. */
import { generateKeyBetween, generateNKeysBetween } from 'fractional-indexing';
import { db, type Priority, type Project, type Task } from './db';

export type Undo = () => Promise<void>;

export const PROJECT_COLORS = ['#4b3fd6', '#0e7490', '#7c3aed', '#db2777', '#ea580c', '#65a30d'];

/** Position keys are compared by code unit, never with localeCompare. */
export function byPosition(
  a: { position: string; id: string },
  b: { position: string; id: string },
) {
  if (a.position !== b.position) return a.position < b.position ? -1 : 1;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

async function topPosition() {
  const all = await db.tasks.toArray();
  const first = all.sort(byPosition)[0];
  return generateKeyBetween(null, first?.position ?? null);
}

export async function ensureProject(name: string): Promise<string> {
  const clean = name.trim();
  return db.transaction('rw', db.projects, async () => {
    const all = (await db.projects.toArray()).sort(byPosition);
    const found = all.find((p) => p.name.toLocaleLowerCase() === clean.toLocaleLowerCase());
    if (found) return found.id;
    const project: Project = {
      id: crypto.randomUUID(),
      name: clean,
      color: PROJECT_COLORS[all.length % PROJECT_COLORS.length]!,
      position: generateKeyBetween(all.at(-1)?.position ?? null, null),
    };
    await db.projects.add(project);
    return project.id;
  });
}

export async function ensureTag(name: string): Promise<string> {
  const clean = name.trim();
  return db.transaction('rw', db.tags, async () => {
    const all = await db.tags.toArray();
    const found = all.find((t) => t.name.toLocaleLowerCase() === clean.toLocaleLowerCase());
    if (found) return found.id;
    const id = crypto.randomUUID();
    await db.tags.add({ id, name: clean });
    return id;
  });
}

export interface NewTask {
  title: string;
  projectId?: string;
  parentId?: string;
  priority?: Priority;
  dueDate?: string;
  dueTime?: string;
  tagIds?: string[];
}

export async function addTask(input: NewTask): Promise<string> {
  const title = input.title.trim();
  if (!title) throw new Error('Task title is empty');
  return db.transaction('rw', db.tasks, async () => {
    const now = Date.now();
    const id = crypto.randomUUID();
    await db.tasks.add({
      ...input,
      id,
      title,
      priority: input.priority ?? 4,
      tagIds: input.tagIds ?? [],
      position: await topPosition(),
      createdAt: now,
      updatedAt: now,
    });
    return id;
  });
}

export type TaskPatch = Partial<
  Pick<
    Task,
    'title' | 'note' | 'priority' | 'dueDate' | 'dueTime' | 'projectId' | 'tagIds' | 'position'
  >
>;

export async function updateTask(id: string, patch: TaskPatch) {
  await db.transaction('rw', db.tasks, async () => {
    await db.tasks.update(id, { ...patch, updatedAt: Date.now() });
    // Subtasks always live in their parent's project.
    if ('projectId' in patch) {
      await db.tasks.where('parentId').equals(id).modify({ projectId: patch.projectId });
    }
  });
}

/** A task and its live subtasks. */
async function family(id: string) {
  const task = await db.tasks.get(id);
  if (!task) return [];
  const children = await db.tasks.where('parentId').equals(id).toArray();
  return [task, ...children].filter((t) => !t.deletedAt);
}

async function setField(ids: string[], field: 'completedAt' | 'deletedAt', value?: number) {
  await db.transaction('rw', db.tasks, async () => {
    const patch: Partial<Task> = { updatedAt: Date.now(), [field]: value };
    for (const id of ids) await db.tasks.update(id, patch);
  });
}

/** Completing a parent also completes its open subtasks; undo reopens exactly those. */
export async function completeTask(id: string): Promise<Undo> {
  const ids = (await family(id)).filter((t) => !t.completedAt).map((t) => t.id);
  await setField(ids, 'completedAt', Date.now());
  return () => setField(ids, 'completedAt', undefined);
}

export async function reopenTask(id: string) {
  const task = await db.tasks.get(id);
  const ids = [id];
  if (task?.parentId) ids.push(task.parentId);
  await setField(ids, 'completedAt', undefined);
}

export async function deleteTask(id: string): Promise<Undo> {
  const ids = (await family(id)).map((t) => t.id);
  await setField(ids, 'deletedAt', Date.now());
  return () => setField(ids, 'deletedAt', undefined);
}

export async function purgeDeleted(olderThanMs = 24 * 60 * 60 * 1000) {
  const limit = Date.now() - olderThanMs;
  await db.tasks.filter((t) => t.deletedAt !== undefined && t.deletedAt < limit).delete();
}

/** `ordered` is the visible list after the move; only the moved task is rewritten. */
export async function moveTask(ordered: Task[], movedId: string) {
  const index = ordered.findIndex((t) => t.id === movedId);
  if (index < 0) return;
  const before = ordered[index - 1]?.position ?? null;
  const after = ordered[index + 1]?.position ?? null;
  if (before !== null && after !== null && before >= after) {
    // Equal keys can appear after merging a backup: renumber the visible list.
    const keys = generateNKeysBetween(null, null, ordered.length);
    await db.transaction('rw', db.tasks, async () => {
      for (const [i, t] of ordered.entries()) await db.tasks.update(t.id, { position: keys[i]! });
    });
    return;
  }
  await updateTask(movedId, { position: generateKeyBetween(before, after) });
}

export async function renameProject(id: string, name: string) {
  if (name.trim()) await db.projects.update(id, { name: name.trim() });
}

/** Tasks in a deleted project move to the inbox. */
export async function deleteProject(id: string) {
  await db.transaction('rw', db.tasks, db.projects, async () => {
    await db.tasks.where('projectId').equals(id).modify({ projectId: undefined });
    await db.projects.delete(id);
  });
}

export async function deleteTag(id: string) {
  await db.transaction('rw', db.tasks, db.tags, async () => {
    await db.tasks
      .where('tagIds')
      .equals(id)
      .modify((t) => {
        t.tagIds = t.tagIds.filter((x) => x !== id);
      });
    await db.tags.delete(id);
  });
}

export async function clearAll() {
  await db.transaction('rw', db.tasks, db.projects, db.tags, async () => {
    await Promise.all([db.tasks.clear(), db.projects.clear(), db.tags.clear()]);
  });
}
