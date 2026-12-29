import Dexie, { type EntityTable } from 'dexie';

export type Priority = 1 | 2 | 3 | 4;

export interface Task {
  id: string;
  projectId?: string;
  parentId?: string;
  title: string;
  note?: string;
  priority: Priority;
  /** YYYY-MM-DD, local calendar date */
  dueDate?: string;
  /** HH:mm */
  dueTime?: string;
  tagIds: string[];
  position: string;
  completedAt?: number;
  deletedAt?: number;
  createdAt: number;
  updatedAt: number;
}

export interface Project {
  id: string;
  name: string;
  color: string;
  position: string;
}

export interface Tag {
  id: string;
  name: string;
}

export const db = new Dexie('todoapp') as Dexie & {
  tasks: EntityTable<Task, 'id'>;
  projects: EntityTable<Project, 'id'>;
  tags: EntityTable<Tag, 'id'>;
};

db.version(1).stores({
  tasks: 'id, projectId, parentId, dueDate, completedAt, *tagIds',
  projects: 'id, position',
  tags: 'id, &name',
});
