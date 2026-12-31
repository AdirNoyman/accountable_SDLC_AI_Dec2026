export function Skeleton({ height = 160, label = "Loading" }: { height?: number; label?: string }) {
  return <div className="skeleton" style={{ height }} role="status" aria-label={label} data-testid="skeleton" />;
}

export function PanelSkeleton() {
  return (
    <div className="stack" aria-busy="true">
      <Skeleton height={44} />
      <Skeleton height={320} />
    </div>
  );
}
