import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { Dashboard } from "../../api/types";
import { formatUsd, formatUsdShort, plural, shortNumber } from "../../lib/format";
import { STAGE_COLOR } from "../../lib/stages";
import { funnelBars } from "./figures";

const animate = typeof window !== "undefined" && !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
const tick = { fill: "var(--muted)", fontSize: 12 };
const axisLine = { stroke: "var(--grid)" };

export function RevenueChart({ monthly }: { monthly: Dashboard["monthly"] }) {
  return (
    <div className="chart" role="img" aria-label="Revenue won per month, last 12 months">
      <ResponsiveContainer>
        <AreaChart data={monthly} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--grid)" />
          <XAxis dataKey="label" tick={tick} axisLine={axisLine} tickLine={false} />
          <YAxis tick={tick} axisLine={false} tickLine={false} tickFormatter={shortNumber} width={56} label={{ value: "USD", angle: -90, position: "insideLeft", fill: "var(--muted)", fontSize: 12 }} />
          <Tooltip formatter={(v) => [formatUsd(Number(v)), "Revenue won"]} labelFormatter={(_l, p) => p?.[0]?.payload?.month ?? ""} />
          <Area type="monotone" dataKey="revenue" stroke="var(--green-text)" strokeWidth={2.5} fill="var(--sea-green)" fillOpacity={0.25} isAnimationActive={animate} dot={{ r: 3, fill: "var(--green-text)" }} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DealsWonChart({ monthly }: { monthly: Dashboard["monthly"] }) {
  return (
    <div className="chart" role="img" aria-label="Deals won per month, last 12 months">
      <ResponsiveContainer>
        <BarChart data={monthly} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--grid)" />
          <XAxis dataKey="label" tick={tick} axisLine={axisLine} tickLine={false} />
          <YAxis tick={tick} axisLine={false} tickLine={false} allowDecimals={false} width={32} />
          <Tooltip formatter={(v) => [plural(Number(v), "deal"), "Won"]} labelFormatter={(_l, p) => p?.[0]?.payload?.month ?? ""} />
          <Bar dataKey="deals" fill="var(--marigold)" radius={[6, 6, 2, 2]} isAnimationActive={animate} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function StageChart({ stages }: { stages: Dashboard["stages"] }) {
  return (
    <div className="chart" role="img" aria-label="Open value by stage">
      <ResponsiveContainer>
        <BarChart data={stages} margin={{ top: 22, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--grid)" />
          <XAxis dataKey="stage" tick={tick} axisLine={axisLine} tickLine={false} />
          <YAxis tick={tick} axisLine={false} tickLine={false} tickFormatter={shortNumber} width={56} label={{ value: "USD", angle: -90, position: "insideLeft", fill: "var(--muted)", fontSize: 12 }} />
          <Tooltip
            cursor={{ fill: "var(--page)" }}
            formatter={(v, _n, item) => [`${formatUsd(Number(v))}, expected ${formatUsd((item?.payload as { expected: number }).expected)}`, "Open value"]}
          />
          <Bar dataKey="value" radius={[8, 8, 3, 3]} isAnimationActive={animate}>
            {stages.map((s) => (
              <Cell key={s.stage} fill={STAGE_COLOR[s.stage]} />
            ))}
            <LabelList dataKey="value" position="top" formatter={(v) => formatUsdShort(Number(v))} style={{ fill: "var(--midnight)", fontSize: 11, fontWeight: 600 }} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function Funnel({ funnel }: { funnel: Dashboard["funnel"] }) {
  return (
    <div className="funnel" role="list" aria-label="Sales funnel">
      {funnelBars(funnel).map((bar) => (
        <div key={bar.stage} className="funnel-row" role="listitem" data-stage={bar.stage}>
          <span>{bar.stage}</span>
          <div className="track">
            <div className="fill" style={{ width: `${bar.width}%`, background: STAGE_COLOR[bar.stage as keyof typeof STAGE_COLOR] }} />
          </div>
          <span className="mono" style={{ textAlign: "right", fontWeight: 600, fontSize: 12 }}>
            {bar.label}
          </span>
        </div>
      ))}
    </div>
  );
}
