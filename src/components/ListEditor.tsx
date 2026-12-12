interface ListEditorProps {
  draft: string;
  dirty: boolean;
  error: string | null;
  nameCount: number;
  tooMany: boolean;
  onDraftChange: (value: string) => void;
  onCommit: () => void;
  onClear: () => void;
  onLoadDemo: () => void;
}

export function ListEditor({
  draft,
  dirty,
  error,
  nameCount,
  tooMany,
  onDraftChange,
  onCommit,
  onClear,
  onLoadDemo,
}: ListEditorProps) {
  return (
    <div className="editor">
      <label className="field">
        <span className="field__label">Participants, one per line</span>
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
          Update list
        </button>
        <button type="button" className="btn btn--ghost" onClick={onClear}>
          Clear entries
        </button>
        <button type="button" className="btn btn--ghost" onClick={onLoadDemo}>
          Load demo
        </button>
      </div>

      <p className="hint">
        Duplicate names stay separate entries. Up to 200 names.
      </p>
    </div>
  );
}