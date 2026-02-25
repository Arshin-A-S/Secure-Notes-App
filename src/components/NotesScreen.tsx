import { useEffect, useState } from "react";
import {
  encryptString,
  decryptString,
} from "../utils/crypto";
import {
  saveNote,
  getAllNotes,
  deleteNote,
  updateNote,
} from "../utils/db";
import type { Note } from "../utils/db";
import { v4 as uuidv4 } from "uuid";
import { Trash2, Pencil } from "lucide-react";

interface Props {
  vaultKey: Uint8Array;
  onLogout: () => void;
}

interface DisplayNote {
  id: string;
  content: string;
  createdAt: number;
}

export default function NotesScreen({ vaultKey, onLogout }: Props) {
  const [text, setText] = useState("");
  const [notes, setNotes] = useState<DisplayNote[]>([]);
  const [noteToDelete, setNoteToDelete] = useState<string | null>(null);

  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState("");

  const importKey = async () => {
    return crypto.subtle.importKey(
      "raw",
      vaultKey as BufferSource,
      { name: "AES-GCM" },
      false,
      ["encrypt", "decrypt"]
    );
  };

  const loadNotes = async () => {
    const stored = await getAllNotes();

    const sorted = stored.sort(
      (a: Note, b: Note) => a.createdAt - b.createdAt
    );

    const key = await importKey();

    const decryptedNotes = await Promise.all(
      sorted.map(async (note: Note) => {
        try {
          const decrypted = await decryptString(note.content, key);
          return {
            id: note.id,
            content: decrypted,
            createdAt: note.createdAt,
          };
        } catch {
          return {
            id: note.id,
            content: "[Decryption Failed]",
            createdAt: note.createdAt,
          };
        }
      })
    );

    setNotes(decryptedNotes);
  };

  useEffect(() => {
    loadNotes();
  }, [vaultKey]);

  const handleSave = async () => {
    if (!text.trim()) return;

    const key = await importKey();
    const encrypted = await encryptString(text, key);

    const newNote = {
      id: uuidv4(),
      content: encrypted,
      createdAt: Date.now(),
    };

    await saveNote(newNote);
    setText("");
    loadNotes();
  };

  const confirmDelete = async () => {
    if (!noteToDelete) return;

    await deleteNote(noteToDelete);
    setNotes((prev) =>
      prev.filter((note) => note.id !== noteToDelete)
    );
    setNoteToDelete(null);
  };

  const startEdit = (note: DisplayNote) => {
    setEditingNoteId(note.id);
    setEditingText(note.content);
  };

  const saveEdit = async (note: DisplayNote) => {
    const key = await importKey();
    const encrypted = await encryptString(editingText, key);

    await updateNote({
      id: note.id,
      content: encrypted,
      createdAt: note.createdAt,
    });

    setEditingNoteId(null);
    setEditingText("");
    loadNotes();
  };

  return (
    <div className="min-h-screen bg-background text-white p-10 relative">
      <div className="flex justify-between mb-6">
        <h1 className="text-3xl font-bold">Your Secure Notes 🔐</h1>

        <button
          onClick={onLogout}
          className="bg-red-500 px-4 py-2 rounded-lg hover:bg-red-600"
        >
          Logout
        </button>
      </div>

      <textarea
        className="w-full p-4 rounded-lg bg-surface mb-4"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Write a secure note..."
      />

      <button
        onClick={handleSave}
        className="bg-primary px-6 py-2 rounded-lg"
      >
        Save Note
      </button>

      <div className="space-y-6 mt-6">
        {notes.map((note, index) => (
          <div
            key={note.id}
            className="relative bg-surface p-5 rounded-xl border border-gray-700"
          >
            {/* Icons */}
            <div className="absolute top-3 right-3 flex gap-2">
              <button
                onClick={() => startEdit(note)}
                className="p-2 rounded-lg text-gray-400 hover:text-blue-400 hover:bg-gray-700 transition"
              >
                <Pencil size={18} />
              </button>

              <button
                onClick={() => setNoteToDelete(note.id)}
                className="p-2 rounded-lg text-gray-400 hover:text-red-500 hover:bg-gray-700 transition"
              >
                <Trash2 size={18} />
              </button>
            </div>

            <div className="font-semibold mb-2 text-purple-400">
              Note {index + 1}:
            </div>

            {editingNoteId === note.id ? (
              <div>
                <textarea
                  className="w-full p-3 rounded-lg bg-gray-800 mb-3"
                  value={editingText}
                  onChange={(e) => setEditingText(e.target.value)}
                />

                <div className="flex gap-3">
                  <button
                    onClick={() => saveEdit(note)}
                    className="px-4 py-2 bg-green-600 rounded-lg hover:bg-green-700"
                  >
                    Save
                  </button>

                  <button
                    onClick={() => setEditingNoteId(null)}
                    className="px-4 py-2 bg-gray-600 rounded-lg hover:bg-gray-700"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className="whitespace-pre-wrap">
                {note.content}
              </div>
            )}
          </div>
        ))}
      </div>

      {noteToDelete && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center">
          <div className="bg-surface p-6 rounded-xl w-80 shadow-2xl">
            <h2 className="text-lg font-semibold mb-4">
              Delete this note?
            </h2>

            <div className="flex justify-end gap-3">
              <button
                onClick={() => setNoteToDelete(null)}
                className="px-4 py-2 rounded-lg bg-gray-600 hover:bg-gray-700"
              >
                Cancel
              </button>

              <button
                onClick={confirmDelete}
                className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700"
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}