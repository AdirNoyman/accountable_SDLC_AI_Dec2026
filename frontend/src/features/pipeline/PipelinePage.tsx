import {
  closestCorners,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { arrayMove, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { useMemo, useState } from "react";
import { useDeals, useMoveDeal } from "../../api/hooks";
import { STAGES, type Deal, type Stage } from "../../api/types";
import { PanelSkeleton } from "../../components/Skeleton";
import { groupByStage, openTotals } from "../../lib/board";
import { formatUsd } from "../../lib/format";
import { isLate } from "../../lib/late";
import { PROBABILITY } from "../../lib/stages";
import { DealForm } from "../deals/DealForm";
import { Column } from "./Column";
import { CardOverlay } from "./DealCard";

type Layout = Record<Stage, number[]>;

const COLUMN_PREFIX = "col:";
const stageOf = (id: string | number): Stage | null =>
  typeof id === "string" && id.startsWith(COLUMN_PREFIX) ? (id.slice(COLUMN_PREFIX.length) as Stage) : null;

function layoutOf(deals: Deal[]): Layout {
  const grouped = groupByStage(deals);
  return Object.fromEntries(STAGES.map((s) => [s, grouped[s].map((d) => d.id)])) as Layout;
}

function findStage(layout: Layout, id: string | number): Stage | null {
  return stageOf(id) ?? STAGES.find((s) => layout[s].includes(id as number)) ?? null;
}

export function PipelinePage() {
  const { data, isPending } = useDeals();
  const move = useMoveDeal();
  const [local, setLocal] = useState<Layout | null>(null);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [adding, setAdding] = useState<Stage | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const byId = useMemo(() => new Map((data ?? []).map((d) => [d.id, d])), [data]);
  const layout = local ?? (data ? layoutOf(data) : null);

  // What each column shows: a card dragged to another column already takes that column's stage and probability.
  const shown = useMemo(() => {
    if (!layout) return null;
    return Object.fromEntries(
      STAGES.map((stage) => [
        stage,
        layout[stage].flatMap((id) => {
          const d = byId.get(id);
          if (!d) return [];
          return [d.stage === stage ? d : { ...d, stage, probability: PROBABILITY[stage], late: isLate(stage, d.close_date) }];
        }),
      ]),
    ) as Record<Stage, Deal[]>;
  }, [layout, byId]);

  if (isPending || !layout || !shown) return <PanelSkeleton />;

  const totalsOfOpen = openTotals(STAGES.flatMap((s) => shown[s]));
  const activeDeal = activeId !== null ? STAGES.flatMap((s) => shown[s]).find((d) => d.id === activeId) : undefined;

  function onDragStart(e: DragStartEvent) {
    setActiveId(Number(e.active.id));
    setLocal(layoutOf(data!));
  }

  function onDragOver({ active, over }: DragOverEvent) {
    if (!over) return;
    setLocal((prev) => {
      const current = prev ?? layoutOf(data!);
      const from = findStage(current, active.id);
      const to = findStage(current, over.id);
      if (!from || !to || from === to) return prev;
      const target = current[to];
      let index = target.length;
      if (stageOf(over.id) === null) {
        const overIndex = target.indexOf(over.id as number);
        const below = active.rect.current.translated && active.rect.current.translated.top > over.rect.top + over.rect.height / 2;
        index = overIndex + (below ? 1 : 0);
      }
      return {
        ...current,
        [from]: current[from].filter((id) => id !== active.id),
        [to]: [...target.slice(0, index), active.id as number, ...target.slice(index)],
      };
    });
  }

  function onDragEnd({ active, over }: DragEndEvent) {
    setActiveId(null);
    const id = Number(active.id);
    const original = byId.get(id);
    if (!over || !original || !local) {
      setLocal(null);
      return;
    }
    let final = local;
    const stage = findStage(final, id)!;
    if (stageOf(over.id) === null && findStage(final, over.id) === stage) {
      const from = final[stage].indexOf(id);
      const to = final[stage].indexOf(over.id as number);
      if (from !== to) final = { ...final, [stage]: arrayMove(final[stage], from, to) };
    }
    const index = final[stage].indexOf(id);
    const before = layoutOf(data!);
    if (stage === original.stage && index === before[stage].indexOf(id)) {
      setLocal(null);
      return;
    }
    setLocal(final);
    move.mutate({ id, stage, index }, { onSettled: () => setLocal(null) });
  }

  return (
    <>
      <div className="board-bar">
        <div>
          <h1>Pipeline</h1>
          <p className="sub">Drag a card to change its stage or its place in a column</p>
        </div>
        <div className="sum">
          <div>
            <div className="k">Open value</div>
            <div className="v mono" data-testid="open-value">
              {formatUsd(totalsOfOpen.value)}
            </div>
          </div>
          <div>
            <div className="k">Expected revenue</div>
            <div className="v mono" data-testid="open-expected">
              {formatUsd(totalsOfOpen.expected)}
            </div>
          </div>
        </div>
      </div>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={onDragStart}
        onDragOver={onDragOver}
        onDragEnd={onDragEnd}
        onDragCancel={() => {
          setActiveId(null);
          setLocal(null);
        }}
      >
        <div className="board-scroll">
          <div className="board">
            {STAGES.map((stage) => (
              <Column key={stage} stage={stage} deals={shown[stage]} onAdd={setAdding} />
            ))}
          </div>
        </div>
        <DragOverlay>{activeDeal ? <CardOverlay deal={activeDeal} /> : null}</DragOverlay>
      </DndContext>
      {adding && <DealForm stage={adding} onClose={() => setAdding(null)} />}
    </>
  );
}
