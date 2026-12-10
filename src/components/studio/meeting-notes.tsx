"use client";

import { useMemo, useRef, useState } from "react";
import { Button, Textarea } from "@/components/ui";
import { setLocalStorageValue, useLocalStorageValue } from "@/lib/client-store";

interface StoredNote {
  id: string;
  projectId: string;
  title: string;
  body: string;
  createdAt: string;
  source: "manual" | "recording";
  tasks: string[];
  transcript?: string;
}

const key = "product-studio-meeting-notes";

function parseNotes(value: string): StoredNote[] {
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function MeetingNotes({ projectId }: { projectId: string }) {
  const notesValue = useLocalStorageValue(key, "[]");
  const notes = useMemo(() => parseNotes(notesValue), [notesValue]);
  const [body, setBody] = useState("");
  const editor = useRef<HTMLTextAreaElement>(null);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const projectNotes = notes
    .filter((note) => note.projectId === projectId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  function resetEditor() {
    setBody("");
    setEditingNoteId(null);
  }

  function saveNote(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = body.trim();
    if (!trimmed) return;
    const title = trimmed.split("\n")[0].slice(0, 64);
    const next = editingNoteId
      ? notes.map((note) => note.id === editingNoteId ? { ...note, title, body: trimmed } : note)
      : [{
          id: crypto.randomUUID(),
          projectId,
          title,
          body: trimmed,
          createdAt: new Date().toISOString(),
          source: "manual" as const,
          tasks: [],
        }, ...notes];
    setLocalStorageValue(key, JSON.stringify(next));
    resetEditor();
  }

  function editNote(note: StoredNote) {
    setBody(note.body);
    setEditingNoteId(note.id);
    editor.current?.focus();
  }

  function deleteNote(note: StoredNote) {
    if (!window.confirm(`Delete “${note.title}”?`)) return;
    setLocalStorageValue(key, JSON.stringify(notes.filter((storedNote) => storedNote.id !== note.id)));
    if (editingNoteId === note.id) resetEditor();
  }

  return (
    <section className="px-1" aria-labelledby="project-meeting-notes">
      <h3 id="project-meeting-notes" className="text-base font-semibold text-fg">Meeting notes</h3>
      <form className="mt-3" onSubmit={saveNote}>
        <Textarea
          ref={editor}
          aria-label={editingNoteId ? "Edit meeting note" : "New meeting note"}
          value={body}
          onChange={(event) => setBody(event.target.value)}
          rows={6}
        />
        <div className="mt-2 flex justify-end gap-2">
          {editingNoteId && <Button type="button" variant="ghost" onClick={resetEditor}>Cancel</Button>}
          <Button type="submit" variant="primary" disabled={!body.trim()}>{editingNoteId ? "Save changes" : "Save note"}</Button>
        </div>
      </form>

      {projectNotes.length > 0 && (
        <ul className="mt-5 divide-y divide-line border-y border-line">
          {projectNotes.map((note) => (
            <li key={note.id}>
              <details className="py-3">
                <summary className="cursor-pointer text-sm font-medium text-fg">
                  {note.title}
                  <time className="ml-2 text-xs font-normal text-muted" dateTime={note.createdAt}>
                    {new Date(note.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                  </time>
                </summary>
                <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-muted">{note.body}</p>
                <div className="mt-2 flex flex-wrap gap-3">
                  <Button
                    type="button"
                    variant="ghost"
                    className="px-0 text-xs"
                    onClick={() => editNote(note)}
                  >
                    Edit note
                  </Button>
                  <Button type="button" variant="ghost" className="px-0 text-xs text-danger" onClick={() => deleteNote(note)}>
                    Delete
                  </Button>
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
