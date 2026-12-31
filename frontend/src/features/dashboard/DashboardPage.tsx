import { useState } from "react";
import { Link } from "react-router-dom";
import { useDashboard, useSaveActivity } from "../../api/hooks";
import { PanelSkeleton, Skeleton } from "../../components/Skeleton";
import { formatDateTime, formatUsd, greeting } from "../../lib/format";
import { DealForm } from "../deals/DealForm";
import { DealsWonChart, Funnel, RevenueChart, StageChart } from "./Charts";
import { FollowUpCard } from "./FollowUpCard";
import { overdueLine, wonSummary } from "./figures";

const SHOWN = 5;

export function DashboardPage() {
  const { data } = useDashboard();
  const markDone = useSaveActivity();
  const [all, setAll] = useState(false);
  const [adding, setAdding] = useState(false);

  if (!data) {
    return (
      <div className="stack" aria-busy="true">
        <Skeleton height={60} label="Loading greeting" />
        <Skeleton height={130} label="Loading follow-ups" />
        <Skeleton height={60} label="Loading figures" />
        <PanelSkeleton />
      </div>
    );
  }

  const shown = all ? data.follow_ups : data.follow_ups.slice(0, SHOWN);
  const tiles: [string, string][] = [
    ["Open pipeline", formatUsd(data.tiles.open_pipeline)],
    ["Expected revenue", formatUsd(data.tiles.expected_revenue)],
    ["Won, 12 months", formatUsd(data.tiles.revenue_won)],
    ["Deals won", String(data.tiles.deals_won)],
  ];

  return (
    <>
      <div className="greet">
        <div>
          <h1>{greeting()}</h1>
          <p className="serif" data-testid="overdue-line">
            {overdueLine(data.overdue_count)}
          </p>
        </div>
        <button type="button" className="btn" onClick={() => setAdding(true)}>
          Add deal
        </button>
      </div>

      <section aria-label="Follow-ups">
        {data.follow_ups.length === 0 ? (
          <div className="panel">
            <p className="muted">No follow-ups to do. Log an activity with a follow-up date and it will show here.</p>
          </div>
        ) : (
          <div className="tasks">
            {shown.map((f) => (
              <FollowUpCard key={f.id} item={f} busy={markDone.isPending} onDone={(id) => markDone.mutate({ id, data: { follow_up_done: true } })} />
            ))}
          </div>
        )}
        {data.follow_ups.length > SHOWN && (
          <p className="tasks-more">
            <button type="button" className="text-btn" onClick={() => setAll((v) => !v)}>
              {all ? "Show fewer follow-ups" : `Show all ${data.follow_ups.length} follow-ups`}
            </button>
          </p>
        )}
      </section>

      <section className="strip" aria-label="Figures">
        {tiles.map(([label, value]) => (
          <div key={label} className="panel kpi" data-testid="tile">
            <span className="l">{label}</span>
            <span className="n mono">{value}</span>
          </div>
        ))}
      </section>

      <div className="dash-grid">
        <section className="panel">
          <div className="panel-head">
            <h2>Revenue won</h2>
            <span className="sub">USD per month</span>
          </div>
          <RevenueChart monthly={data.monthly} />
        </section>
        <section className="panel">
          <div className="panel-head">
            <h2>Deals won</h2>
            <span className="sub">Per month</span>
          </div>
          <DealsWonChart monthly={data.monthly} />
        </section>
      </div>

      <div className="dash-grid even">
        <section className="panel">
          <div className="panel-head">
            <h2>Open pipeline by stage</h2>
            <span className="sub">Value, with expected revenue on hover</span>
          </div>
          <StageChart stages={data.stages} />
        </section>
        <section className="panel">
          <div className="panel-head">
            <h2>Sales funnel</h2>
            <span className="sub">Value at each stage or later</span>
          </div>
          <Funnel funnel={data.funnel} />
          <p className="sub" style={{ marginTop: 16 }}>
            {wonSummary(data.funnel)}
          </p>
        </section>
      </div>

      <section className="panel" aria-label="Recent activity">
        <div className="panel-head">
          <h2>Recent activity</h2>
        </div>
        {data.recent_activity.length === 0 ? (
          <p className="muted">Nothing has happened yet.</p>
        ) : (
          <ul className="feed">
            {data.recent_activity.map((a) => (
              <li key={a.id} data-type={a.type}>
                <i className="dot" style={{ background: `var(--type-${a.type})` }} />
                <span>
                  {a.description} on{" "}
                  <Link className="link" to={`/${a.parent_type === "deal" ? "deals" : "contacts"}/${a.parent_id}`}>
                    {a.parent_name}
                  </Link>
                </span>
                <span className="muted mono" style={{ fontSize: 12 }}>
                  {formatDateTime(a.occurred_at)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
      {adding && <DealForm onClose={() => setAdding(false)} />}
    </>
  );
}
