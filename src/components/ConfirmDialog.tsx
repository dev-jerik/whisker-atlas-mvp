export interface ConfirmRequest {
  kind: "clear" | "new-raffle" | "finish" | "load-demo";
  title: string;
  message: string;
  confirmLabel: string;
}

interface ConfirmDialogProps {
  request: ConfirmRequest | null;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  request,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!request) return null;

  return (
    <div
      className="modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-title"
      aria-describedby="confirm-message"
    >
      <h2 id="confirm-title">{request.title}</h2>
      <p id="confirm-message">{request.message}</p>
      <div className="modal__actions">
        <button type="button" className="btn btn--ghost" onClick={onCancel}>
          Cancel
        </button>
        <button type="button" className="btn btn--primary" onClick={onConfirm}>
          {request.confirmLabel}
        </button>
      </div>
    </div>
  );
}