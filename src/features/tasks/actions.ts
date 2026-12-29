import { toast } from 'sonner';
import type { Task } from '@/db/db';
import { completeTask, deleteTask, type Undo, updateTask } from '@/db/repo';
import i18n from '@/i18n';
import { shiftDay, toDay } from '@/lib/date';
import { run } from '@/lib/run';

function offerUndo(message: string, undo: Undo) {
  toast(message, {
    duration: 5000,
    action: { label: i18n.t('undo'), onClick: () => void run(undo) },
  });
}

export async function complete(id: string) {
  const undo = await run(() => completeTask(id));
  if (undo) offerUndo(i18n.t('taskCompleted'), undo);
}

export async function remove(id: string) {
  const undo = await run(() => deleteTask(id));
  if (undo) offerUndo(i18n.t('taskDeleted'), undo);
}

export async function postpone(task: Task) {
  await run(async () => {
    await updateTask(task.id, { dueDate: shiftDay(toDay(new Date()), 1) });
    offerUndo(i18n.t('taskPostponed'), () => updateTask(task.id, { dueDate: task.dueDate }));
  });
}
