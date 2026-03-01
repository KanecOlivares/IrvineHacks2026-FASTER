import { openDB, IDBPDatabase } from 'idb';

const DB_NAME = 'faster_db';
const STORE_NAME = 'workspaces';
const DB_VERSION = 1;

export interface UserWorkspace {
  email: string;
  transactions: any[];
  updatedAt: number;
}

export async function initDB(): Promise<IDBPDatabase> {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'email' });
      }
    },
  });
}

export async function saveWorkspace(workspace: UserWorkspace) {
  const db = await initDB();
  // We need to strip things that can't be cloned if necessary,
  // but IndexedDB can handle File objects and Blob URLs if we store the Files.
  // Note: ObjectURLs are transient, so we should store the File and re-create URL on load.
  await db.put(STORE_NAME, workspace);
}

export async function getWorkspace(email: string): Promise<UserWorkspace | undefined> {
  const db = await initDB();
  return db.get(STORE_NAME, email);
}

export async function deleteWorkspace(email: string) {
  const db = await initDB();
  await db.delete(STORE_NAME, email);
}
