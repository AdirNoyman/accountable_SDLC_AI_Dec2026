import { useEffect, useId, useRef, type ReactNode } from "react";

interface Props {
  title: string;
  variant: "drawer" | "dialog";
  onClose: () => void;
  children: ReactNode;
  alert?: boolean;
}

/** Shared shell for the side drawer and the centered dialog: Escape closes, focus moves inside. */
export function Modal({ title, variant, onClose, children, alert }: Props) {
  const titleId = useId();
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const first = box.current?.querySelector<HTMLElement>("input, select, textarea, button:not([data-close])");
    (first ?? box.current)?.focus();
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      previous?.focus?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className={`scrim ${variant === "drawer" ? "right" : "center"}`} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={box}
        className={variant === "drawer" ? "drawer" : "dialog"}
        role={alert ? "alertdialog" : "dialog"}
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <h2 id={titleId} style={{ fontSize: 20 }}>
          {title}
        </h2>
        {children}
      </div>
    </div>
  );
}
