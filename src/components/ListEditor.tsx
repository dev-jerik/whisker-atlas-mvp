interface ListEditorProps {
  draft: string;
  dirty: boolean;
  error: string | null;
  nameCount: number;
  tooMany: boolean;
  onDraftChange: (value: string) => void;
  onCommit: () => void;
}

export function ListEditor({
  draft,
  dirty,
  error,
  nameCount,
  tooMany,
  onDraftChange,
  onCommit,
}: ListEditorProps) {
  return (
    <div className="editor">
      <label className="field">
        <span className="field__label">Bulk replace list, one per line</span>
        <textarea
          className="textarea"
          value={draft}
          onChange={(event) => onDraftChange(event.target.value)}
          rows={5}
          placeholder={"Ana\nBruno\nCarla"}
          spellCheck={false}
        />
      </label>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      <div className="editor__meta">
        {tooMany
          ? "Too many names — please trim to 200 or fewer"
          : `${nameCount} ${nameCount === 1 ? "name" : "names"}`}
      </div>

      <div className="editor__actions">
        <button
          type="button"
          className="btn btn--ghost"
          onClick={onCommit}
          disabled={!dirty}
        >
          Replace list
        </button>
      </div>

      <p className="hint">
        Replacing the list is available before the first draw. Duplicate names
        stay separate entries. Up to 200 names.
      </p>
    </div>
  );
}