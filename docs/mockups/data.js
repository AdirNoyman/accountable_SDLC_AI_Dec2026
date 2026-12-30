/* Sample data and small helpers shared by the mockups. Today in the mockups is 2026-12-30. */
const TODAY = "2026-12-30";

const STAGES = [
  { key: "New", prob: 10, color: "#118AB2", ink: "#fff" },
  { key: "Qualified", prob: 25, color: "#FFC145", ink: "#073B4C" },
  { key: "Proposal", prob: 50, color: "#F78C6B", ink: "#073B4C" },
  { key: "Negotiation", prob: 75, color: "#4A7886", ink: "#fff" },
  { key: "Won", prob: 100, color: "#06D6A0", ink: "#073B4C" },
  { key: "Lost", prob: 0, color: "#CDD8DB", ink: "#073B4C" },
];
const stage = (k) => STAGES.find((s) => s.key === k);

const DEALS = [
  { id: 1, name: "Website redesign", org: "Harbor & Pine", value: 18000, close: "2027-02-15", stage: "New" },
  { id: 2, name: "Fleet tracking pilot", org: "Northwind Logistics", value: 24000, close: "2027-03-10", stage: "New" },
  { id: 3, name: "Training licences", org: "Brightleaf Academy", value: 9500, close: "2027-02-28", stage: "New" },
  { id: 4, name: "Annual support plan", org: "Kestrel Health", value: 36000, close: "2027-01-31", stage: "Qualified" },
  { id: 5, name: "Warehouse sensors", org: "Northwind Logistics", value: 52000, close: "2026-12-15", stage: "Qualified" },
  { id: 6, name: "Brand refresh", org: "Harbor & Pine", value: 14000, close: "2027-02-05", stage: "Qualified" },
  { id: 7, name: "Clinic scheduling suite", org: "Kestrel Health", value: 78000, close: "2027-01-20", stage: "Proposal" },
  { id: 8, name: "Campus rollout", org: "Brightleaf Academy", value: 41000, close: "2026-12-20", stage: "Proposal" },
  { id: 9, name: "Packaging line upgrade", org: "Ferrow Foods", value: 66000, close: "2027-02-12", stage: "Proposal" },
  { id: 10, name: "Cold-chain monitoring", org: "Ferrow Foods", value: 92000, close: "2027-01-10", stage: "Negotiation" },
  { id: 11, name: "Regional distribution", org: "Northwind Logistics", value: 118000, close: "2027-01-25", stage: "Negotiation" },
  { id: 12, name: "Menu analytics", org: "Saffron & Salt", value: 27000, close: "2026-12-28", stage: "Negotiation" },
  { id: 13, name: "Payroll integration", org: "Kestrel Health", value: 32000, close: "2026-12-18", stage: "Won" },
  { id: 14, name: "Seasonal campaign", org: "Harbor & Pine", value: 14000, close: "2026-12-09", stage: "Won" },
  { id: 15, name: "Loyalty app", org: "Saffron & Salt", value: 22000, close: "2026-11-27", stage: "Won" },
  { id: 16, name: "Legacy migration", org: "Ferrow Foods", value: 45000, close: "2026-12-02", stage: "Lost" },
  { id: 17, name: "Pop-up kiosks", org: "Saffron & Salt", value: 12000, close: "2026-11-14", stage: "Lost" },
];
const isOpen = (d) => d.stage !== "Won" && d.stage !== "Lost";
const isLate = (d) => isOpen(d) && d.close < TODAY;
const prob = (d) => stage(d.stage).prob;
const sum = (a) => a.reduce((x, y) => x + y, 0);
const OPEN = DEALS.filter(isOpen);
const OPEN_VALUE = sum(OPEN.map((d) => d.value));
const EXPECTED = Math.round(sum(OPEN.map((d) => (d.value * prob(d)) / 100)));

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WON_REVENUE = [38000, 54000, 21000, 86000, 62000, 41000, 118000, 67000, 92000, 58000, 104000, 46000];
const WON_COUNT = [2, 3, 1, 4, 3, 2, 5, 3, 4, 3, 5, 2];
const WON_REVENUE_TOTAL = sum(WON_REVENUE);
const WON_COUNT_TOTAL = sum(WON_COUNT);

/* Funnel: value of deals now at each stage or later. Lost deals are left out. */
const FUNNEL = ["New", "Qualified", "Proposal", "Negotiation", "Won"].map((k, i, arr) => {
  const later = OPEN.filter((d) => arr.indexOf(d.stage) >= i);
  const won = k === "Won";
  const wonAlso = i <= 4 ? { value: WON_REVENUE_TOTAL, count: WON_COUNT_TOTAL } : { value: 0, count: 0 };
  return {
    key: k,
    value: won ? WON_REVENUE_TOTAL : sum(later.map((d) => d.value)) + wonAlso.value,
    count: won ? WON_COUNT_TOTAL : later.length + wonAlso.count,
  };
});

const OVERDUE_COUNT = 2;
const FOLLOWUPS = [
  { text: "Send revised quote", parent: "Menu analytics", kind: "deal", due: "2026-12-22" },
  { text: "Call back about contract terms", parent: "Cold-chain monitoring", kind: "deal", due: "2026-12-28" },
  { text: "Confirm site visit", parent: "Priya Raman", kind: "contact", due: "2026-12-31" },
  { text: "Email security questionnaire", parent: "Clinic scheduling suite", kind: "deal", due: "2027-01-05" },
  { text: "Check in after launch", parent: "Maya Ortiz", kind: "contact", due: "2027-01-08" },
];
const ACTIVITY = [
  { type: "Moved", text: "Moved from Proposal to Negotiation", parent: "Cold-chain monitoring", when: "Today, 09:40" },
  { type: "Call", text: "Walked through pricing with the finance lead", parent: "Regional distribution", when: "Yesterday" },
  { type: "Moved", text: "Moved from Negotiation to Won", parent: "Payroll integration", when: "Dec 18" },
  { type: "Email", text: "Sent the revised scope and timeline", parent: "Priya Raman", when: "Dec 17" },
  { type: "Note", text: "Wants a decision before the budget closes", parent: "Menu analytics", when: "Dec 16" },
  { type: "Moved", text: "Moved from Qualified to Lost", parent: "Legacy migration", when: "Dec 2" },
];

/* Formatting */
const usd = (n) => "USD " + n.toLocaleString("en-US");
const usdK = (n) => "USD " + (n >= 1e6 ? (n / 1e6).toFixed(2) + "M" : Math.round(n / 1000) + "K");
const fmtDate = (iso) => new Date(iso + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" });
const daysFromToday = (iso) =>
  Math.round((new Date(iso + "T00:00:00") - new Date(TODAY + "T00:00:00")) / 86400000);

/* Icons (simple strokes) */
const ICONS = {
  dashboard: '<rect x="3" y="3" width="7" height="9" rx="2"/><rect x="14" y="3" width="7" height="5" rx="2"/><rect x="14" y="12" width="7" height="9" rx="2"/><rect x="3" y="16" width="7" height="5" rx="2"/>',
  organizations: '<rect x="4" y="3" width="11" height="18" rx="2"/><path d="M15 9h4a1 1 0 0 1 1 1v11h-5M8 8h3M8 12h3M8 16h3"/>',
  contacts: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.4c2 .7 3.5 2.6 3.5 5.6"/>',
  deals: '<path d="M3 12V4h8l10 10-8 8L3 12z"/><circle cx="7.5" cy="8.5" r="1.3"/>',
  pipeline: '<rect x="3" y="4" width="5" height="16" rx="1.5"/><rect x="9.5" y="4" width="5" height="10" rx="1.5"/><rect x="16" y="4" width="5" height="13" rx="1.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5"/>',
};
const icon = (name, size = 20) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`;

/* Chart builders return SVG strings. */
const AXIS = 'font-family="JetBrains Mono, monospace" font-size="11" fill="#55737F"';
function frame(w, h, p, max, ticks, fmt) {
  let s = "";
  for (let i = 0; i <= ticks; i++) {
    const v = (max / ticks) * i;
    const y = p.t + (h - p.t - p.b) * (1 - v / max);
    s += `<line x1="${p.l}" x2="${w - p.r}" y1="${y}" y2="${y}" stroke="#E4EBED"/>`;
    s += `<text x="${p.l - 8}" y="${y + 4}" text-anchor="end" ${AXIS}>${fmt(v)}</text>`;
  }
  return s;
}
function lineSvg(vals, labels, o = {}) {
  const w = o.w || 600, h = o.h || 240, color = o.color || "#06D6A0";
  const p = { l: 46, r: 18, t: 14, b: 28 };
  const max = o.max || Math.ceil(Math.max(...vals) / 40000) * 40000;
  const fmt = o.fmt || ((v) => (v === 0 ? "0" : v / 1000 + "K"));
  const x = (i) => p.l + (i * (w - p.l - p.r)) / (vals.length - 1);
  const y = (v) => p.t + (h - p.t - p.b) * (1 - v / max);
  const pts = vals.map((v, i) => `${x(i)},${y(v)}`);
  let s = `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img">` + frame(w, h, p, max, 4, fmt);
  if (o.area) s += `<path d="M${x(0)},${y(0)} L${pts.join(" L")} L${x(vals.length - 1)},${y(0)} Z" fill="${color}" fill-opacity="0.14"/>`;
  s += `<polyline points="${pts.join(" ")}" fill="none" stroke="${o.stroke || color}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`;
  vals.forEach((v, i) => {
    const last = i === vals.length - 1;
    s += `<circle cx="${x(i)}" cy="${y(v)}" r="${last ? 5.5 : 3.5}" fill="${last ? "#fff" : color}" stroke="${o.stroke || color}" stroke-width="${last ? 3 : 0}"/>`;
    s += `<text x="${x(i)}" y="${h - 8}" text-anchor="middle" ${AXIS}>${labels[i]}</text>`;
  });
  return s + "</svg>";
}
function barSvg(vals, labels, o = {}) {
  const w = o.w || 600, h = o.h || 240, color = o.color || "#118AB2";
  const p = { l: 34, r: 12, t: 14, b: 28 };
  const max = o.max || Math.ceil(Math.max(...vals) / 3) * 3;
  const fmt = o.fmt || ((v) => String(v));
  const slot = (w - p.l - p.r) / vals.length, bw = slot * 0.56;
  let s = `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img">` + frame(w, h, p, max, 3, fmt);
  vals.forEach((v, i) => {
    const x = p.l + slot * i + (slot - bw) / 2;
    const y = p.t + (h - p.t - p.b) * (1 - v / max);
    const last = i === vals.length - 1;
    s += `<rect x="${x}" y="${y}" width="${bw}" height="${h - p.b - y}" rx="5" fill="${color}" ${o.dimOthers && !last ? 'fill-opacity="0.55"' : ""}/>`;
    s += `<text x="${x + bw / 2}" y="${h - 8}" text-anchor="middle" ${AXIS}>${labels[i]}</text>`;
  });
  return s + "</svg>";
}
const navTo = (view) => (location.hash = "#" + view);
const currentView = () => (location.hash === "#pipeline" ? "pipeline" : "dashboard");
