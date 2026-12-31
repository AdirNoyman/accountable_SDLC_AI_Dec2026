from datetime import date

from sqlalchemy import Connection, select

from .. import clock
from ..tables import activities, deals
from . import activities as activity_service
from .common import OPEN_STAGES, STAGES

MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]


def _last_12_months(today: date) -> list[str]:
    keys = []
    year, month = today.year, today.month
    for _ in range(12):
        keys.append(f"{year:04d}-{month:02d}")
        month -= 1
        if month == 0:
            year, month = year - 1, 12
    return list(reversed(keys))


def _expected(value: int, probability: int) -> float:
    return value * probability / 100


def build(conn: Connection) -> dict:
    today = clock.today()
    rows = [dict(r._mapping) for r in conn.execute(select(deals))]

    open_deals = [d for d in rows if d["stage"] in OPEN_STAGES]
    months = _last_12_months(today)
    monthly = {key: {"month": key, "label": MONTH_NAMES[int(key[5:]) - 1], "revenue": 0, "deals": 0} for key in months}
    for d in rows:
        if d["stage"] == "Won" and d["close_date"][:7] in monthly:
            bucket = monthly[d["close_date"][:7]]
            bucket["revenue"] += d["value"]
            bucket["deals"] += 1

    funnel = []
    for i, stage in enumerate(STAGES[:5]):
        reached = [d for d in rows if d["stage"] != "Lost" and STAGES.index(d["stage"]) >= i]
        funnel.append({"stage": stage, "value": sum(d["value"] for d in reached), "count": len(reached)})

    stages = []
    for stage in OPEN_STAGES:
        in_stage = [d for d in open_deals if d["stage"] == stage]
        stages.append(
            {
                "stage": stage,
                "value": sum(d["value"] for d in in_stage),
                "expected": round(sum(_expected(d["value"], d["probability"]) for d in in_stage)),
                "count": len(in_stage),
            }
        )

    follow_ups = [
        a
        for a in activity_service.list_all(conn)
        if a["follow_up_date"] and not a["follow_up_done"]
    ]
    today_iso = today.isoformat()
    for a in follow_ups:
        a["days_from_today"] = (date.fromisoformat(a["follow_up_date"]) - today).days
    follow_ups.sort(key=lambda a: (a["follow_up_date"] >= today_iso, a["follow_up_date"], a["id"]))

    return {
        "today": today_iso,
        "tiles": {
            "open_pipeline": sum(d["value"] for d in open_deals),
            "expected_revenue": round(sum(_expected(d["value"], d["probability"]) for d in open_deals)),
            "revenue_won": sum(m["revenue"] for m in monthly.values()),
            "deals_won": sum(m["deals"] for m in monthly.values()),
        },
        "monthly": list(monthly.values()),
        "funnel": funnel,
        "stages": stages,
        "recent_activity": activity_service.list_all(conn, recent=10),
        "follow_ups": follow_ups,
        "overdue_count": sum(1 for a in follow_ups if a["overdue"]),
    }
