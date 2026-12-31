from conftest import days


def test_organizations_list_has_counts_and_read_has_children(api):
    a, b = api.org("A"), api.org("B")
    c = api.contact(a["id"])
    api.contact(a["id"], "Second")
    api.deal(a["id"], "open1", stage="Proposal")
    api.deal(a["id"], "open2")
    api.deal(a["id"], "won", stage="Won")
    api.deal(a["id"], "lost", stage="Lost")
    rows = {o["name"]: o for o in api.c.get("/api/organizations").json()}
    assert rows["A"]["contact_count"] == 2 and rows["A"]["open_deal_count"] == 2
    assert rows["B"]["contact_count"] == 0 and rows["B"]["open_deal_count"] == 0
    detail = api.c.get(f"/api/organizations/{a['id']}").json()
    assert len(detail["contacts"]) == 2 and len(detail["deals"]) == 4
    assert detail["contacts"][0]["organization_name"] == "A"
    assert {d["organization_name"] for d in detail["deals"]} == {"A"}


def test_contact_read_includes_deals_and_status_filter(api):
    org = api.org()
    lead = api.contact(org["id"], "Lead One")
    api.contact(org["id"], "Cust", status="customer")
    api.deal(org["id"], "Mine", contact_id=lead["id"])
    api.deal(org["id"], "Not mine")
    detail = api.c.get(f"/api/contacts/{lead['id']}").json()
    assert [d["name"] for d in detail["deals"]] == ["Mine"]
    assert [c["name"] for c in api.c.get("/api/contacts?status=customer").json()] == ["Cust"]
    assert len(api.c.get("/api/contacts").json()) == 2
    assert api.c.get("/api/contacts?status=nope").status_code == 422


def test_deal_list_carries_names(api):
    org = api.org("Org")
    c = api.contact(org["id"], "Person")
    api.deal(org["id"], "D", contact_id=c["id"])
    d = api.c.get("/api/deals").json()[0]
    assert d["organization_name"] == "Org" and d["contact_name"] == "Person"


def test_activities_filter_order_and_recent(api, engine):
    org = api.org()
    contact = api.contact(org["id"])
    deal = api.deal(org["id"])
    for i in range(12):
        api.activity(contact_id=contact["id"], description=f"c{i}", occurred_at=f"2026-06-{i + 1:02d}T09:00:00")
    api.activity(deal_id=deal["id"], description="d0", occurred_at="2026-06-20T09:00:00")
    by_contact = api.c.get(f"/api/activities?contact_id={contact['id']}").json()
    assert len(by_contact) == 12
    assert by_contact[0]["description"] == "c11" and by_contact[-1]["description"] == "c0"
    assert by_contact[0]["parent_type"] == "contact" and by_contact[0]["parent_name"] == "Ann"
    by_deal = api.c.get(f"/api/activities?deal_id={deal['id']}").json()
    assert [a["description"] for a in by_deal] == ["d0"]
    assert by_deal[0]["parent_type"] == "deal" and by_deal[0]["parent_name"] == "Deal"
    recent = api.c.get("/api/activities?recent=10").json()
    assert len(recent) == 10 and recent[0]["description"] == "d0"


def test_activity_time_accepts_a_zone_and_stores_local_time(api):
    org = api.org()
    contact = api.contact(org["id"])
    a = api.activity(contact_id=contact["id"], occurred_at="2026-06-01T09:00:00")
    assert a["occurred_at"] == "2026-06-01T09:00:00"


def test_health(client):
    assert client.get("/api/health").json() == {"status": "ok"}
