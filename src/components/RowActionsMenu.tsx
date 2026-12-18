import { useEffect, useRef, useState, type KeyboardEvent } from 'react';

interface RowActionsMenuProps {
  /** Used in the trigger's accessible name, e.g. "Actions for WHOLE FOODS". */
  label: string;
  onEdit: () => void;
  onDelete: () => void;
}

/**
 * A ⋮ button that opens an Edit / Delete menu.
 *
 * The menu uses `position: fixed` from the trigger's rect, so the table's
 * `overflow: hidden` does not clip it on the last rows.
 */
export function RowActionsMenu({ label, onEdit, onDelete }: RowActionsMenuProps) {
  const [position, setPosition] = useState<{ top: number; right: number } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const isOpen = position !== null;

  const close = (returnFocus: boolean) => {
    setPosition(null);
    if (returnFocus) triggerRef.current?.focus();
  };

  const open = () => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    setPosition({ top: rect.bottom + 4, right: window.innerWidth - rect.right });
  };

  useEffect(() => {
    if (!isOpen) return;
    menuRef.current?.querySelector<HTMLButtonElement>('button')?.focus();

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!menuRef.current?.contains(target) && !triggerRef.current?.contains(target)) {
        close(false);
      }
    };
    const onScrollOrResize = () => close(false);

    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('scroll', onScrollOrResize, true);
    window.addEventListener('resize', onScrollOrResize);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('scroll', onScrollOrResize, true);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [isOpen]);

  const onMenuKeyDown = (event: KeyboardEvent) => {
    const items = Array.from(
      menuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? [],
    );
    const index = items.indexOf(document.activeElement as HTMLButtonElement);
    if (event.key === 'Escape') {
      event.preventDefault();
      close(true);
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      items[(index + 1) % items.length]?.focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      items[(index - 1 + items.length) % items.length]?.focus();
    } else if (event.key === 'Tab') {
      close(false);
    }
  };

  return (
    // Stop clicks and keys here from also selecting the row.
    <div
      className="row-actions"
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <button
        ref={triggerRef}
        type="button"
        className="row-actions-trigger"
        aria-label={`Actions for ${label}`}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        onClick={() => (isOpen ? close(false) : open())}
      >
        <span aria-hidden="true">⋮</span>
      </button>

      {position && (
        <div
          ref={menuRef}
          className="row-actions-menu"
          role="menu"
          aria-label={`Actions for ${label}`}
          style={{ top: position.top, right: position.right }}
          onKeyDown={onMenuKeyDown}
        >
          <button
            type="button"
            role="menuitem"
            className="row-actions-item"
            onClick={() => {
              close(true);
              onEdit();
            }}
          >
            Edit
          </button>
          <button
            type="button"
            role="menuitem"
            className="row-actions-item row-actions-item--danger"
            onClick={() => {
              close(true);
              onDelete();
            }}
          >
            Delete
          </button>
        </div>
      )}
    </div>
  );
}
