import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db, type Task } from '@/db/db';
import * as repo from '@/db/repo';
import { createBackup, restoreBackup } from '@/features/backup/backup';
import { parseBackup } from '@/features/backup/schema';
import { skyAt } from '@/features/sky/palette';
import { parseQuickAdd } from '@/features/tasks/parser';
import { selectTasks } from '@/features/tasks/views';

// Tuesday, 29 December 2026
const now = new Date(2026, 11, 29, 10, 0);

describe('parseQuickAdd', () => {
  it('reads date, time, project, tag and priority', () => {
    const p = parseQuickAdd('Rapor yaz yarın 15:00 #iş @acil !1', now);
    expect(p).toMatchObject({
      title: 'Rapor yaz',
      dueDate: '2026-12-30',
      dueTime: '15:00',
      projectName: 'iş',
      tagNames: ['acil'],
      priority: 1,
    });
  });

  it('handles English words, weekdays, capitals and next week', () => {
    expect(parseQuickAdd('Call Friday', now).dueDate).toBe('2027-01-01');
    expect(parseQuickAdd('Call TUESDAY', now).dueDate).toBe('2027-01-05');
    expect(parseQuickAdd('Plan next week', now).dueDate).toBe('2027-01-05');
    expect(parseQuickAdd('Plan gelecek hafta', now)).toMatchObject({
      title: 'Plan',
      dueDate: '2027-01-05',
    });
  });

  it('rolls a past day.month into next year and rejects impossible dates', () => {
    expect(parseQuickAdd('Vergi 15.01', now).dueDate).toBe('2027-01-15');
    const invalid = parseQuickAdd('Sürüm 31.02', now);
    expect(invalid.title).toBe('Sürüm 31.02');
    expect(invalid.dueDate).toBeUndefined();
  });

  it('keeps a dismissed token as text', () => {
    const [token] = parseQuickAdd('yarın film', now).tokens;
    const p = parseQuickAdd('yarın film', now, new Set([token!.key]));
    expect(p.title).toBe('yarın film');
    expect(p.dueDate).toBeUndefined();
  });

  it('assumes today for a bare time', () => {
    expect(parseQuickAdd('Toplantı 9:30', now)).toMatchObject({
      dueDate: '2026-12-29',
      dueTime: '09:30',
    });
  });
});

describe('storage', () => {
  beforeEach(repo.clearAll);
  const inbox = async () =>
    selectTasks(await db.tasks.toArray(), { type: 'inbox' }, '2026-12-29', {
      projects: [],
      tags: [],
    });
  const titles = (list: Task[]) => list.map((t) => t.title);

  it('adds newest first and reorders', async () => {
    await repo.addTask({ title: 'a' });
    await repo.addTask({ title: 'b' });
    const c = await repo.addTask({ title: 'c' });
    const [first, second, third] = await inbox();
    expect(titles([first!, second!, third!])).toEqual(['c', 'b', 'a']);
    await repo.moveTask([second!, third!, first!], c);
    expect(titles(await inbox())).toEqual(['b', 'a', 'c']);
  });

  it('completes and deletes with subtasks, and undoes only what it changed', async () => {
    const parent = await repo.addTask({ title: 'parent' });
    const open = await repo.addTask({ title: 'open', parentId: parent });
    const done = await repo.addTask({ title: 'done', parentId: parent });
    await repo.completeTask(done);

    const undoComplete = await repo.completeTask(parent);
    expect(await inbox()).toHaveLength(0);
    await undoComplete();
    expect((await db.tasks.get(open))!.completedAt).toBeUndefined();
    expect((await db.tasks.get(done))!.completedAt).toBeDefined();

    const undoDelete = await repo.deleteTask(parent);
    expect(await inbox()).toHaveLength(0);
    await undoDelete();
    expect(await inbox()).toHaveLength(2);
  });

  it('moves tasks to the inbox when their project is deleted', async () => {
    const projectId = await repo.ensureProject('İş');
    expect(await repo.ensureProject('İş')).toBe(projectId);
    await repo.addTask({ title: 'x', projectId });
    await repo.deleteProject(projectId);
    expect(titles(await inbox())).toEqual(['x']);
  });

  it('round-trips a backup and merges tags by name', async () => {
    const tag = await repo.ensureTag('acil');
    await repo.addTask({ title: 'x', tagIds: [tag] });
    const backup = parseBackup(JSON.stringify(await createBackup()));

    await repo.clearAll();
    const other = await repo.ensureTag('acil');
    await restoreBackup(backup, 'merge');
    expect((await db.tags.toArray()).map((t) => t.id)).toEqual([other]);
    expect((await inbox())[0]!.tagIds).toEqual([other]);

    await restoreBackup(backup, 'replace');
    expect(await db.tasks.count()).toBe(1);
  });

  it('rejects files that are not a backup', () => {
    expect(() => parseBackup('{"app":"other"}')).toThrow();
    expect(() => parseBackup('not json')).toThrow();
  });
});

describe('skyAt', () => {
  it('blends between stops and has no jump at midnight', () => {
    expect(skyAt(23 * 60).stars).toBe(1);
    expect(skyAt(13 * 60).stars).toBe(0);
    expect(skyAt(8 * 60).stars).toBeGreaterThan(0);
    expect(skyAt(0)).toEqual(skyAt(24 * 60 - 0.001));
  });
});
