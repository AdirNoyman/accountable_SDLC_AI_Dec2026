from sqlalchemy import func, select

from app.tables import activities, contacts, deals, organizations


def count(engine, table):
    with engine.connect() as conn:
        return conn.execute(select(func.count()).select_from(table)).scalar_one()


def build_org(api):
    org = api.org("Doomed")
    c1, c2 = api.contact(org["id"], "C1"), api.contact(org["id"], "C2")
    d1 = api.deal(org["id"], "D1", contact_id=c1["id"], stage="Proposal")
    d2 = api.deal(org["id"], "D2")
    api.activity(contact_id=c1["id"])
    api.activity(contact_id=c2["id"])
    api.activity(deal_id=d1["id"])
    api.activity(deal_id=d2["id"])
    api.c.post(f"/api/deals/{d2['id']}/move", json={"stage": "Won", "index": 0})  # adds a stage entry
    return org, (c1, c2), (d1, d2)


def test_organization_impact_equals_rows_removed(api, engine):
    other = api.org("Safe")
    safe_contact = api.contact(other["id"])
    api.activity(contact_id=safe_contact["id"])
    org, _, _ = build_org(api)
    before = {t.name: count(engine, t) for t in (organizations, contacts, deals, activities)}
    impact = api.c.get(f"/api/organizations/{org['id']}/delete-impact").json()
    assert impact == {"name": "Doomed", "contacts": 2, "deals": 2, "activities": 5}
    assert api.c.delete(f"/api/organizations/{org['id']}").status_code == 200
    after = {t.name: count(engine, t) for t in (organizations, contacts, deals, activities)}
    assert before["contacts"] - after["contacts"] == impact["contacts"]
    assert before["deals"] - after["deals"] == impact["deals"]
    assert before["activities"] - after["activities"] == impact["activities"]
    assert before["organizations"] - after["organizations"] == 1
    # other organizations are untouched
    assert after["contacts"] == 1 and after["activities"] == 1


def test_deleting_an_organization_renumbers_columns_for_other_deals(api):
    keep = api.org("Keep")
    gone = api.org("Gone")
    api.deal(keep["id"], "k1")
    api.deal(gone["id"], "g1")
    api.deal(keep["id"], "k2")
    api.c.delete(f"/api/organizations/{gone['id']}")
    assert [d["position"] for d in api.deals_in("New")] == [0, 1]


def test_contact_impact_and_delete_clears_main_contact_but_keeps_deals(api, engine):
    org, (c1, _), (d1, _) = build_org(api)
    impact = api.c.get(f"/api/contacts/{c1['id']}/delete-impact").json()
    assert impact == {"name": "C1", "activities": 1, "deals": 1}
    before = count(engine, activities)
    assert api.c.delete(f"/api/contacts/{c1['id']}").status_code == 200
    assert before - count(engine, activities) == impact["activities"]
    deal = api.c.get(f"/api/deals/{d1['id']}").json()
    assert deal["contact_id"] is None and deal["contact_name"] is None
    # the deal's own activity is still there
    assert len(api.c.get(f"/api/activities?deal_id={d1['id']}").json()) == 1


def test_deal_impact_and_delete_removes_its_activities_only(api, engine):
    org, (c1, _), (d1, d2) = build_org(api)
    impact = api.c.get(f"/api/deals/{d2['id']}/delete-impact").json()
    assert impact == {"name": "D2", "activities": 2}
    before = count(engine, activities)
    api.c.delete(f"/api/deals/{d2['id']}")
    assert before - count(engine, activities) == 2
    assert api.c.get(f"/api/deals/{d2['id']}").status_code == 404
    # contact activities are not affected
    assert len(api.c.get(f"/api/activities?contact_id={c1['id']}").json()) == 1


def test_deleting_a_deal_keeps_column_positions_contiguous(api):
    org = api.org()
    deals_ = [api.deal(org["id"], n) for n in "abc"]
    api.c.delete(f"/api/deals/{deals_[0]['id']}")
    assert [d["position"] for d in api.deals_in("New")] == [0, 1]


def test_delete_missing_records_gives_plain_404(api):
    for path, text in (("organizations", "Organization"), ("contacts", "Contact"), ("deals", "Deal")):
        r = api.c.delete(f"/api/{path}/12345")
        assert r.status_code == 404 and r.json()["detail"] == f"{text} not found."
        r = api.c.get(f"/api/{path}/12345/delete-impact")
        assert r.status_code == 404
    assert api.c.delete("/api/activities/12345").status_code == 404
