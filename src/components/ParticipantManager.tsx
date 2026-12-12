import { useState } from "react";
import type { FormEvent } from "react";
import type { Participant } from "../types";

interface ParticipantManagerProps {
  participants: Participant[];
  max: number;
  onAdd: (name: string) => string | null;
  onEdit: (id: string, name: string) => string | null;
  onRemove: (id: string) => void;
}

export function ParticipantManager({
  participants,
  max,
  onAdd,
  onEdit,
  onRemove,
}: ParticipantManagerProps) {
  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  const submitAdd = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const error = onAdd(newName);
    if (error) {
      setLocalError(error);
      return;
    }
    setNewName("");
    setLocalError(null);
  };

  const startEdit = (participant: Participant) => {
    setEditingId(participant.id);
    setEditName(participant.name);
    setLocalError(null);
  };

  const saveEdit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingId) return;
    const error = onEdit(editingId, editName);
    if (error) {
      setLocalError(error);
      return;
    }
    setEditingId(null);
    setEditName("");
    setLocalError(null);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditName("");
    setLocalError(null);
  };

  return (
    <div className="manager">
      <div className="manager__head">
        <span className="field__label">Participants</span>
        <span className="muted">
          {participants.length} / {max}
        </span>
      </div>

      {participants.length === 0 ? (
        <p className="manager__empty">
          No participants yet. Add a name below or replace the list above.
        </p>
      ) : (
        <ul className="manager__list">
          {participants.map((participant) => (
            <li key={participant.id} className="manager__row">
              {editingId === participant.id ? (
                <form className="manager__edit" onSubmit={saveEdit}>
                  <input
                    className="manager__input"
                    value={editName}
                    onChange={(event) => setEditName(event.target.value)}
                    aria-label={`Edit ${participant.name}`}
                    autoFocus
                  />
                  <button type="submit" className="btn btn--primary">
                    Save
                  </button>
                  <button
                    type="button"
                    className="btn btn--ghost"
                    onClick={cancelEdit}
                  >
                    Cancel
                  </button>
                </form>
              ) : (
                <>
                  <span className="manager__name">{participant.name}</span>
                  <span className="manager__row-actions">
                    <button
                      type="button"
                      className="btn btn--ghost"
                      onClick={() => startEdit(participant)}
                      aria-label={`Edit ${participant.name}`}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn btn--ghost"
                      onClick={() => onRemove(participant.id)}
                      aria-label={`Remove ${participant.name}`}
                    >
                      Remove
                    </button>
                  </span>
                </>
              )}
            </li>
          ))}
        </ul>
      )}

      <form className="manager__add" onSubmit={submitAdd}>
        <input
          className="manager__input"
          value={newName}
          onChange={(event) => setNewName(event.target.value)}
          placeholder="Add a name"
          aria-label="Add participant name"
        />
        <button
          type="submit"
          className="btn btn--primary"
          disabled={participants.length >= max}
        >
          Add
        </button>
      </form>

      {localError && (
        <p className="error" role="alert">
          {localError}
        </p>
      )}

      <p className="hint">
        Duplicate names stay separate entries. Editing keeps the participant&apos;s
        identity; removing updates the eligible pool.
      </p>
    </div>
  );
}