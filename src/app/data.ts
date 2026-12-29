import { useLiveQuery } from 'dexie-react-hooks';
import { createContext, useContext } from 'react';
import { db } from '@/db/db';
import { byPosition } from '@/db/repo';

/** Live data; updates when any tab writes. */
export function useLiveData() {
  return useLiveQuery(async () => {
    const [tasks, projects, tags] = await Promise.all([
      db.tasks.toArray(),
      db.projects.toArray(),
      db.tags.toArray(),
    ]);
    return {
      tasks,
      projects: projects.sort(byPosition),
      tags: tags.sort((a, b) => a.name.localeCompare(b.name)),
    };
  });
}

export type Data = NonNullable<ReturnType<typeof useLiveData>>;
export const DataContext = createContext<Data | null>(null);
export const useData = () => useContext(DataContext)!;
