from conftest import days


def build(api):
    """A small fixed dataset. Today is 2026-06-15, so the 12 months run 2025-07 to 2026-06."""
    org = api.org()
    contact = api.contact(org["id"])
    made = {}

    def deal(name, stage, value, close, prob=None):
        d = api.deal(org["id"], name, stage=stage, value=value, close_date=close, probability=prob)
        made[name] = d
        return d

    deal("won-jun", "Won", 10000, "2026-06-02")
    deal("won-jun-2", "Won", 5000, "2026-06-14")
    deal("won-mar", "Won", 20000, "2026-03-31")
    deal("won-jul-25", "Won", 7000, "2025-07-01")
    deal("won-too-old", "Won", 99999, "2025-06-30")
    deal("won-future", "Won", 88888, "2026-07-01")
    deal("lost", "Lost", 50000, "2026-05-01")
    deal("new", "New", 1000, days(10))  # 10%
    deal("qual", "Qualified", 2000, days(-4))  # 25%, late
    deal("prop", "Proposal", 4000, days(20))  # 50%
    deal("prop-hand", "Proposal", 4000, days(20), prob=100)
    deal("nego", "Negotiation", 8000, days(5))  # 75%
    return org, contact, made


def test_tiles_months_and_stages(api):
    build(api)
    d = api.c.get("/api/dashboard").json()
    assert d["today"] == "2026-06-15"
    assert d["tiles"] == {
        "open_pipeline": 1000 + 2000 + 4000 + 4000 + 8000,
        "expected_revenue": round(100 + 500 + 2000 + 4000 + 6000),
        "revenue_won": 10000 + 5000 + 20000 + 7000,
        "deals_won": 4,
    }
    months = d["monthly"]
    assert len(months) == 12
    assert months[0]["month"] == "2025-07" and months[-1]["month"] == "2026-06"
    by_month = {m["month"]: m for m in months}
    assert by_month["2026-06"]["revenue"] == 15000 and by_month["2026-06"]["deals"] == 2
    assert by_month["2026-03"]["revenue"] == 20000
    assert by_month["2025-07"]["revenue"] == 7000
    assert by_month["2026-01"] == {"month": "2026-01", "label": "Jan", "revenue": 0, "deals": 0}
    stages = {s["stage"]: s for s in d["stages"]}
    assert list(stages) == ["New", "Qualified", "Proposal", "Negotiation"]
    assert stages["Proposal"] == {"stage": "Proposal", "value": 8000, "expected": 6000, "count": 2}
    assert stages["Negotiation"]["expected"] == 6000


def test_funnel_is_cumulative_and_excludes_lost(api):
    build(api)
    funnel = {f["stage"]: f for f in api.c.get("/api/dashboard").json()["funnel"]}
    assert list(funnel) == ["New", "Qualified", "Proposal", "Negotiation", "Won"]
    won_value = 10000 + 5000 + 20000 + 7000 + 99999 + 88888
    assert funnel["Won"] == {"stage": "Won", "value": won_value, "count": 6}
    assert funnel["Negotiation"]["value"] == 8000 + won_value
    assert funnel["Proposal"]["value"] == 8000 + 8000 + won_value
    assert funnel["Qualified"]["value"] == 2000 + 8000 + 8000 + won_value
    assert funnel["New"]["value"] == 1000 + 2000 + 8000 + 8000 + won_value
    assert funnel["New"]["count"] == 12 - 1  # every deal except the lost one
    values = [f["value"] for f in funnel.values()]
    assert values == sorted(values, reverse=True)


def test_recent_activity_is_the_ten_latest(api):
    org, contact, made = build(api)
    for i in range(11):
        api.activity(contact_id=contact["id"], description=f"n{i}", occurred_at=f"2026-06-{i + 1:02d}T08:00:00")
    api.c.post(f"/api/deals/{made['new']['id']}/move", json={"stage": "Qualified", "index": 0})
    recent = api.c.get("/api/dashboard").json()["recent_activity"]
    assert len(recent) == 10
    assert recent[0]["description"] == "Moved from New to Qualified"
    assert recent[0]["parent_type"] == "deal" and recent[0]["parent_name"] == "new"
    times = [a["occurred_at"] for a in recent]
    assert times == sorted(times, reverse=True)


def test_follow_ups_order_and_done_excluded(api):
    org, contact, made = build(api)
    deal = made["nego"]
    api.activity(contact_id=contact["id"], description="upcoming-late", follow_up_date=days(7))
    api.activity(contact_id=contact["id"], description="overdue-new", follow_up_date=days(-2))
    api.activity(deal_id=deal["id"], description="overdue-old", follow_up_date=days(-9))
    api.activity(deal_id=deal["id"], description="today", follow_up_date=days(0))
    api.activity(contact_id=contact["id"], description="upcoming-soon", follow_up_date=days(1))
    done = api.activity(contact_id=contact["id"], description="finished", follow_up_date=days(-3))
    api.c.patch(f"/api/activities/{done['id']}", json={"follow_up_done": True})
    api.activity(contact_id=contact["id"], description="no follow-up")
    d = api.c.get("/api/dashboard").json()
    assert [f["description"] for f in d["follow_ups"]] == [
        "overdue-old",
        "overdue-new",
        "today",
        "upcoming-soon",
        "upcoming-late",
    ]
    assert d["overdue_count"] == 2
    first = d["follow_ups"][0]
    assert first["overdue"] is True and first["days_from_today"] == -9
    assert first["parent_type"] == "deal" and first["parent_name"] == "nego"


def test_marking_a_deal_won_and_a_new_follow_up_change_the_dashboard(api):
    org, contact, made = build(api)
    before = api.c.get("/api/dashboard").json()
    api.c.post(f"/api/deals/{made['nego']['id']}/move", json={"stage": "Won", "index": 0})
    api.activity(contact_id=contact["id"], follow_up_date=days(2))
    after = api.c.get("/api/dashboard").json()
    assert after["tiles"]["revenue_won"] == before["tiles"]["revenue_won"] + 8000
    assert after["tiles"]["deals_won"] == before["tiles"]["deals_won"] + 1
    assert after["tiles"]["open_pipeline"] == before["tiles"]["open_pipeline"] - 8000
    assert after["monthly"][-1]["revenue"] == before["monthly"][-1]["revenue"] + 8000
    assert len(after["follow_ups"]) == len(before["follow_ups"]) + 1


def test_empty_database_gives_zeros(api):
    d = api.c.get("/api/dashboard").json()
    assert d["tiles"] == {"open_pipeline": 0, "expected_revenue": 0, "revenue_won": 0, "deals_won": 0}
    assert len(d["monthly"]) == 12 and all(m["revenue"] == 0 for m in d["monthly"])
    assert d["follow_ups"] == [] and d["recent_activity"] == []
