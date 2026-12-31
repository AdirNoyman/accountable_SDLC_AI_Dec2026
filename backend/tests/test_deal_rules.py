from conftest import TODAY, days


def test_new_deal_defaults(api):
    org = api.org()
    deal = api.deal(org["id"])
    assert deal["stage"] == "New"
    assert deal["probability"] == 10
    assert deal["close_date"] == days(30)
    assert deal["late"] is False


def test_stage_sets_probability_on_create(api):
    org = api.org()
    assert api.deal(org["id"], stage="Proposal")["probability"] == 50


def test_stage_change_sets_probability_and_keeps_hand_set_value_until_next_change(api):
    org = api.org()
    deal = api.deal(org["id"], stage="Qualified")
    # hand-set probability is kept while the stage stays the same
    r = api.c.patch(f"/api/deals/{deal['id']}", json={"probability": 33})
    assert r.json()["probability"] == 33
    r = api.c.patch(f"/api/deals/{deal['id']}", json={"value": 2000})
    assert r.json()["probability"] == 33
    # a stage change replaces it
    r = api.c.patch(f"/api/deals/{deal['id']}", json={"stage": "Proposal"})
    assert r.json()["probability"] == 50


def test_won_and_lost_set_close_date_to_today_and_it_stays_editable(api):
    org = api.org()
    for stage, prob in (("Won", 100), ("Lost", 0)):
        deal = api.deal(org["id"], name=stage, close_date=days(40))
        r = api.c.post(f"/api/deals/{deal['id']}/move", json={"stage": stage, "index": 0})
        moved = next(d for d in r.json() if d["id"] == deal["id"])
        assert moved["close_date"] == TODAY.isoformat()
        assert moved["probability"] == prob
        r = api.c.patch(f"/api/deals/{deal['id']}", json={"close_date": days(-5)})
        assert r.json()["close_date"] == days(-5)


def test_stage_change_creates_activity_including_won_and_lost(api):
    org = api.org()
    deal = api.deal(org["id"])
    for stage in ("Qualified", "Won"):
        api.c.post(f"/api/deals/{deal['id']}/move", json={"stage": stage, "index": 0})
    api.c.post(f"/api/deals/{deal['id']}/move", json={"stage": "Lost", "index": 0})
    entries = api.c.get(f"/api/activities?deal_id={deal['id']}").json()
    assert [e["description"] for e in entries][::-1] == [
        "Moved from New to Qualified",
        "Moved from Qualified to Won",
        "Moved from Won to Lost",
    ]
    assert all(e["type"] == "stage_change" and e["occurred_at"].startswith("2026-06-15") for e in entries)


def test_stage_change_through_patch_follows_the_same_rules_as_a_move(api):
    org = api.org()
    deal = api.deal(org["id"], close_date=days(40))
    # the edit form sends every field, including unchanged probability and close date
    r = api.c.patch(
        f"/api/deals/{deal['id']}",
        json={"name": "Deal", "stage": "Won", "probability": deal["probability"], "close_date": deal["close_date"]},
    )
    body = r.json()
    assert body["stage"] == "Won"
    assert body["probability"] == 100
    assert body["close_date"] == TODAY.isoformat()
    entries = api.c.get(f"/api/activities?deal_id={deal['id']}").json()
    assert entries[0]["description"] == "Moved from New to Won"


def test_patch_keeps_probability_and_date_set_by_hand_together_with_a_stage_change(api):
    org = api.org()
    deal = api.deal(org["id"])
    r = api.c.patch(
        f"/api/deals/{deal['id']}",
        json={"stage": "Won", "probability": 90, "close_date": days(-3)},
    )
    assert r.json()["probability"] == 90
    assert r.json()["close_date"] == days(-3)


def test_same_stage_patch_creates_no_stage_entry(api):
    org = api.org()
    deal = api.deal(org["id"])
    api.c.patch(f"/api/deals/{deal['id']}", json={"stage": "New", "value": 5})
    assert api.c.get(f"/api/activities?deal_id={deal['id']}").json() == []


def test_late_only_for_open_deals_before_today(api):
    org = api.org()
    cases = [
        ("open-past", "Negotiation", -1, True),
        ("open-today", "New", 0, False),
        ("open-future", "Proposal", 5, False),
        ("won-past", "Won", -10, False),
        ("lost-past", "Lost", -10, False),
    ]
    for name, stage, offset, _ in cases:
        api.deal(org["id"], name=name, stage=stage, close_date=days(offset))
    late = {d["name"]: d["late"] for d in api.c.get("/api/deals").json()}
    assert late == {name: expected for name, _, _, expected in cases}


def test_stage_change_entries_cannot_be_created_edited_or_given_a_follow_up(api):
    org = api.org()
    deal = api.deal(org["id"])
    r = api.c.post(
        "/api/activities",
        json={"type": "stage_change", "deal_id": deal["id"], "description": "Moved from New to Won"},
    )
    assert r.status_code == 422
    api.c.post(f"/api/deals/{deal['id']}/move", json={"stage": "Qualified", "index": 0})
    entry = api.c.get(f"/api/activities?deal_id={deal['id']}").json()[0]
    r = api.c.patch(f"/api/activities/{entry['id']}", json={"description": "x"})
    assert r.status_code == 422
    r = api.c.patch(f"/api/activities/{entry['id']}", json={"follow_up_date": days(3)})
    assert r.status_code == 422
    # but it can be deleted
    assert api.c.delete(f"/api/activities/{entry['id']}").status_code == 204


def test_deal_contact_must_belong_to_the_deals_organization(api):
    a, b = api.org("A"), api.org("B")
    contact_b = api.contact(b["id"])
    r = api.c.post("/api/deals", json={"name": "X", "organization_id": a["id"], "contact_id": contact_b["id"], "value": 1})
    assert r.status_code == 422
    assert "must belong" in r.json()["detail"]
    deal = api.deal(a["id"])
    r = api.c.patch(f"/api/deals/{deal['id']}", json={"contact_id": contact_b["id"]})
    assert r.status_code == 422


def test_changing_a_deals_organization_while_its_contact_stays_is_rejected(api):
    a, b = api.org("A"), api.org("B")
    contact = api.contact(a["id"])
    deal = api.deal(a["id"], contact_id=contact["id"])
    r = api.c.patch(f"/api/deals/{deal['id']}", json={"organization_id": b["id"]})
    assert r.status_code == 422
    r = api.c.patch(f"/api/deals/{deal['id']}", json={"organization_id": b["id"], "contact_id": None})
    assert r.status_code == 200 and r.json()["contact_id"] is None


def test_contact_cannot_move_organization_while_main_contact_of_a_deal(api):
    a, b = api.org("A"), api.org("B")
    contact = api.contact(a["id"])
    deal = api.deal(a["id"], contact_id=contact["id"])
    r = api.c.patch(f"/api/contacts/{contact['id']}", json={"organization_id": b["id"]})
    assert r.status_code == 422
    api.c.patch(f"/api/deals/{deal['id']}", json={"contact_id": None})
    r = api.c.patch(f"/api/contacts/{contact['id']}", json={"organization_id": b["id"]})
    assert r.status_code == 200
    assert r.json()["organization_name"] == "B"
