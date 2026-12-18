import { useEffect, useId, useRef, type ReactNode } from 'react';

interface ModalProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

/**
 * A modal on the native <dialog>. `showModal()` makes the page behind it
 * inert, keeps focus inside and closes on Escape. On close, focus goes back to the
 * element that had it before the dialog opened.
 *
 * The parent owns open/closed state: render <Modal> to open it, and stop
 * rendering it in `onClose` to close it.
 */
export function Modal({ title, onClose, children }: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    // The browser's own focus return does not work here: React runs this
    // cleanup after it removes the <dialog> from the DOM. So restore it here.
    const previouslyFocused = document.activeElement as HTMLElement | null;
    if (!dialog.open) dialog.showModal();
    // showModal() focuses the first focusable element (the close button).
    // Move focus to the first field instead.
    dialog.querySelector<HTMLElement>('input, select, textarea')?.focus();
    return () => {
      dialog.close();
      previouslyFocused?.focus();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="modal"
      aria-labelledby={titleId}
      onCancel={(event) => {
        // Escape: let React state close the dialog, so the two stay in sync.
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        // A click on the backdrop has the <dialog> itself as its target.
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="modal-body">
        <div className="modal-header">
          <h2 id={titleId}>{title}</h2>
          <button
            type="button"
            className="modal-close"
            aria-label="Close"
            onClick={onClose}
          >
            <span aria-hidden="true">×</span>
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
