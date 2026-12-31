import { useEffect, useState } from "react";
import { dismissToast, subscribeToasts, type ToastMessage } from "./toastStore";

export function ToastHost() {
  const [items, setItems] = useState<ToastMessage[]>([]);
  useEffect(() => subscribeToasts(setItems), []);
  return (
    <div className="toasts" role="status" aria-live="polite">
      {items.map((t) => (
        <div key={t.id} className={`toast ${t.kind}`}>
          <span>{t.text}</span>
          <button type="button" onClick={() => dismissToast(t.id)} aria-label="Dismiss message">
            Close
          </button>
        </div>
      ))}
    </div>
  );
}
