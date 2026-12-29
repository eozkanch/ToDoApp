import { db, type Project, type Tag, type Task } from '@/db/db';
import type { Backup } from './schema';

export async function createBackup(): Promise<Backup> {
  return db.transaction('r', db.tasks, db.projects, db.tags, async () => ({
    app: 'todoapp' as const,
    version: 1 as const,
    exportedAt: new Date().toISOString(),
    tasks: (await db.tasks.toArray())
      .filter((t) => !t.deletedAt)
      .map(({ deletedAt: _, ...t }) => t),
    projects: await db.projects.toArray(),
    tags: await db.tags.toArray(),
  }));
}

/** merge: the newer copy of a task wins. replace: current data is removed first. */
export async function restoreBackup(backup: Backup, mode: 'merge' | 'replace') {
  await db.transaction('rw', db.tasks, db.projects, db.tags, async () => {
    if (mode === 'replace') {
      await Promise.all([db.tasks.clear(), db.projects.clear(), db.tags.clear()]);
    }

    await db.projects.bulkPut(backup.projects as Project[]);

    // Tag names are unique: map an incoming tag onto an existing one with the same name.
    const existing: Tag[] = await db.tags.toArray();
    const remap = new Map<string, string>();
    for (const tag of backup.tags) {
      const same = existing.find(
        (t) => t.name.toLocaleLowerCase() === tag.name.toLocaleLowerCase(),
      );
      if (same) remap.set(tag.id, same.id);
      else {
        await db.tags.put(tag);
        existing.push(tag);
      }
    }

    for (const incoming of backup.tasks as Task[]) {
      const current = await db.tasks.get(incoming.id);
      if (current && !current.deletedAt && current.updatedAt >= incoming.updatedAt) continue;
      await db.tasks.put({
        ...incoming,
        tagIds: [...new Set(incoming.tagIds.map((t) => remap.get(t) ?? t))],
      });
    }

    // Drop references that point nowhere.
    const projects = new Set((await db.projects.toArray()).map((p) => p.id));
    const tags = new Set((await db.tags.toArray()).map((t) => t.id));
    const all = await db.tasks.toArray();
    const byId = new Map(all.map((t) => [t.id, t]));
    await db.tasks.toCollection().modify((t) => {
      if (t.projectId && !projects.has(t.projectId)) t.projectId = undefined;
      const parent = t.parentId ? byId.get(t.parentId) : undefined;
      if (t.parentId && (!parent || parent.id === t.id || parent.parentId)) t.parentId = undefined;
      t.tagIds = t.tagIds.filter((x) => tags.has(x));
    });
  });
}

export async function downloadBackup() {
  const backup = await createBackup();
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = `todo-backup-${backup.exportedAt.slice(0, 10)}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  localStorage.setItem('lastBackupAt', String(Date.now()));
}
