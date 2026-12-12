import { ModalDialog } from './ModalDialog.jsx';

export function ConfirmDialog({ open, onClose, title, message, confirmLabel = 'Delete', onConfirm, busy }) {
  return (
    <ModalDialog open={open} onClose={onClose} title={title} size="sm">
      <p style={{ margin: 0 }}>{message}</p>
      <div className="dialog-footer">
        <button type="button" className="btn" autoFocus onClick={onClose} disabled={busy}>
          Cancel
        </button>
        <button type="button" className="btn btn-danger" onClick={onConfirm} disabled={busy}>
          {busy ? 'Deleting...' : confirmLabel}
        </button>
      </div>
    </ModalDialog>
  );
}
