import React, { useEffect, useRef } from "react";
import Icon from "./Icons";

// Native <dialog>: focus trap, Escape and top-layer stacking come from the browser.
export default function Sheet({ open, onClose, title, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    if (!d?.showModal) return;
    if (open && !d.open) {
      d.showModal();
      d.querySelector("h2")?.focus({ preventScroll: true });
    }
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      className="k-sheet"
      aria-label={title}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="k-sheet-body">
        <div className="k-sheet-grip" aria-hidden="true" />
        <header className="k-sheet-head">
          <h2 tabIndex={-1}>{title}</h2>
          <button type="button" aria-label="Close" onClick={onClose}>
            <Icon name="close" />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
