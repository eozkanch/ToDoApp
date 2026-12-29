import { generateNKeysBetween } from 'fractional-indexing';
import { db } from './db';

/** Example tasks, written once when the database is first created. */
export function registerSeed(titles: () => string[]) {
  db.on('populate', (tx) => {
    const list = titles();
    const keys = generateNKeysBetween(null, null, list.length);
    const now = Date.now();
    tx.table('tasks').bulkAdd(
      list.map((title, i) => ({
        id: crypto.randomUUID(),
        title,
        priority: 4,
        tagIds: [],
        position: keys[i],
        createdAt: now,
        updatedAt: now,
      })),
    );
  });
}
