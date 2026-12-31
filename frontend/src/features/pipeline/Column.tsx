import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import type { Deal, Stage } from "../../api/types";
import { formatUsd, formatUsdShort } from "../../lib/format";
import { totals } from "../../lib/board";
import { isOpen, STAGE_COLOR, STAGE_INK } from "../../lib/stages";
import { DealCard } from "./DealCard";

interface Props {
  stage: Stage;
  deals: Deal[];
  onAdd: (stage: Stage) => void;
}

export function Column({ stage, deals, onAdd }: Props) {
  const { setNodeRef } = useDroppable({ id: `col:${stage}` });
  const t = totals(deals);
  const open = isOpen(stage);
  return (
    <section className="col" aria-label={`${stage} column`} data-stage={stage}>
      <div className="col-head" style={{ background: STAGE_COLOR[stage], color: STAGE_INK[stage] }}>
        <h2 style={{ fontSize: 14 }}>{stage}</h2>
        <span className="mono" data-testid="count">
          {t.count}
        </span>
      </div>
      <div className="col-meta mono">
        <span data-testid="value">{open ? formatUsd(t.value) : formatUsdShort(t.value)}</span>
        {open && <span data-testid="expected">{formatUsdShort(t.expected)} exp.</span>}
      </div>
      <div ref={setNodeRef} className="col-drop">
        <SortableContext items={deals.map((d) => d.id)} strategy={verticalListSortingStrategy}>
          {deals.map((d) => (
            <DealCard key={d.id} deal={d} />
          ))}
        </SortableContext>
      </div>
      <button type="button" className="add-deal" onClick={() => onAdd(stage)} aria-label={`Add deal to ${stage}`}>
        Add deal
      </button>
    </section>
  );
}
