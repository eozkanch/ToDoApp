import * as z from 'zod';
import { isDay } from '@/lib/date';

// The CSP forbids eval; stop Zod from probing for it.
z.config({ jitless: true });

export const MAX_BACKUP_BYTES = 10 * 1024 * 1024;

const id = z.string().min(1).max(100);
const stamp = z.number().int().nonnegative();

const schema = z.object({
  app: z.literal('todoapp'),
  version: z.literal(1),
  exportedAt: z.string(),
  tasks: z.array(
    z.object({
      id,
      projectId: id.optional(),
      parentId: id.optional(),
      title: z.string().min(1).max(2000),
      note: z.string().max(20_000).optional(),
      priority: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
      dueDate: z.string().refine(isDay).optional(),
      dueTime: z
        .string()
        .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
        .optional(),
      tagIds: z.array(id).max(100),
      position: z
        .string()
        .max(200)
        .regex(/^[0-9A-Za-z]+$/),
      completedAt: stamp.optional(),
      createdAt: stamp,
      updatedAt: stamp,
    }),
  ),
  projects: z.array(
    z.object({
      id,
      name: z.string().min(1).max(200),
      color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
      position: z
        .string()
        .max(200)
        .regex(/^[0-9A-Za-z]+$/),
    }),
  ),
  tags: z.array(z.object({ id, name: z.string().min(1).max(200) })),
});

export type Backup = z.infer<typeof schema>;

export function parseBackup(text: string): Backup {
  if (text.length > MAX_BACKUP_BYTES) throw new Error('Backup is too large');
  return schema.parse(JSON.parse(text));
}
