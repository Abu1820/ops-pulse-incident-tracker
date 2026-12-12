import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

/**
 * Native <dialog> modal wrapper using showModal() so browser top-layer,
 * inert background, and Esc handling work natively without custom focus traps.
 */
export function ModalDialog({ open, onClose, title, size = 'md', children }) {
  const dialogRef = useRef(null);
  const headingId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleClose = () => {
    const dialog = dialogRef.current;
    if (dialog) {
      dialog.returnValue = '';
    }
    onClose?.();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={headingId}
      className={size === 'sm' ? 'dialog-sm' : undefined}
      onClose={handleClose}
      closedby="closerequest"
    >
      <div className="dialog-header">
        <h1 id={headingId}>{title}</h1>
        <button
          type="button"
          className="btn btn-sm"
          aria-label={`Close ${title}`}
          onClick={() => dialogRef.current?.close()}
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>
      <div className="dialog-body">{open ? children : null}</div>
    </dialog>
  );
}
