import { openDB } from "idb";

export interface Note {
  id: string;
  content: string; // encrypted
  createdAt: number;
}

export async function getDB() {
  return openDB("secure-notes-db", 1, {
    upgrade(db) {
      if (!db.objectStoreNames.contains("notes")) {
        db.createObjectStore("notes", { keyPath: "id" });
      }
    },
  });
}

export async function saveNote(note: Note) {
  const db = await getDB();
  await db.put("notes", note);
}

export async function getAllNotes(): Promise<Note[]> {
  const db = await getDB();
  return db.getAll("notes");
}

export async function deleteNote(id: string): Promise<void> {
  const db = await getDB();
  await db.delete("notes", id);
}

export async function updateNote(updated: Note): Promise<void> {
  const db = await getDB();
  await db.put("notes", updated);
}