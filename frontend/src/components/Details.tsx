import type { ReactNode } from "react";

export function Details({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="details">
      {items.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value || <span className="muted">Not set</span>}</dd>
        </div>
      ))}
    </dl>
  );
}
