import pytest

from conftest import days


def test_activity_needs_exactly_one_parent(api):
    org = api.org()
    contact = api.contact(org["id"])
    deal = api.deal(org["id"])
    both = api.c.post(
        "/api/activities", json={"type": "note", "description": "x", "contact_id": contact["id"], "deal_id": deal["id"]}
    )
    neither = api.c.post("/api/activities", json={"type": "note", "description": "x"})
    assert both.status_code == 422 and neither.status_code == 422
    assert "contact or a deal" in both.json()["detail"]


def test_activity_table_rejects_two_parents_even_from_code(engine, api):
    import sqlalchemy

    from app.tables import activities

    org = api.org()
    contact = api.contact(org["id"])
    deal = api.deal(org["id"])
    with pytest.raises(sqlalchemy.exc.IntegrityError):
        with engine.begin() as conn:
            conn.execute(
                activities.insert().values(
                    type="note",
                    contact_id=contact["id"],
                    deal_id=deal["id"],
                    description="x",
                    occurred_at="2026-01-01T00:00:00",
                    follow_up_done=False,
                    created_at="2026-01-01T00:00:00",
                )
            )


def test_foreign_keys_are_enforced(engine):
    import sqlalchemy

    from app.tables import contacts

    with pytest.raises(sqlalchemy.exc.IntegrityError):
        with engine.begin() as conn:
            conn.execute(contacts.insert().values(name="x", organization_id=999, status="lead", created_at="x"))


@pytest.mark.parametrize(
    "path, body, message",
    [
        ("organizations", {"name": ""}, "Name is required."),
        ("organizations", {"name": "   "}, "Name is required."),
        ("organizations", {}, "Name is required."),
        ("contacts", {"name": "A"}, "Organization is required."),
        ("contacts", {"name": "A", "organization_id": 1, "status": "friend"}, "Status is not one of the allowed values."),
        ("deals", {"name": "D", "organization_id": 1, "value": -1}, "Value must be 0 or more."),
        ("deals", {"name": "D", "organization_id": 1, "value": 1, "probability": 101}, "Probability must be 100 or less."),
        ("deals", {"name": "D", "organization_id": 1, "value": 1, "probability": -1}, "Probability must be 0 or more."),
        ("deals", {"name": "D", "organization_id": 1, "value": 1, "stage": "Maybe"}, "Stage is not one of the allowed values."),
        ("deals", {"name": "D", "organization_id": 1}, "Value is required."),
        ("deals", {"name": "D", "organization_id": 1, "value": 1, "close_date": "soon"}, "Close date is not a valid date."),
        ("activities", {"type": "fax", "description": "x", "deal_id": 1}, "Type is not one of the allowed values."),
        ("activities", {"type": "note", "description": "", "deal_id": 1}, "Description is required."),
    ],
)
def test_required_fields_ranges_and_enums(api, path, body, message):
    api.org()
    r = api.c.post(f"/api/{path}", json=body)
    assert r.status_code == 422
    assert isinstance(r.json()["detail"], str)
    assert message in r.json()["detail"]


def test_value_zero_and_probability_bounds_are_allowed(api):
    org = api.org()
    for prob in (0, 100):
        assert api.deal(org["id"], value=0, probability=prob)["probability"] == prob


def test_defaults_for_contact_and_activity(api):
    org = api.org()
    contact = api.contact(org["id"])
    assert contact["status"] == "lead"
    activity = api.activity(contact_id=contact["id"])
    assert activity["occurred_at"] == "2026-06-15T10:30:00"
    assert activity["follow_up_done"] is False
    assert activity["follow_up_date"] is None


def test_follow_up_done_without_a_follow_up_is_rejected_or_ignored(api):
    org = api.org()
    contact = api.contact(org["id"])
    activity = api.activity(contact_id=contact["id"], follow_up_done=True)
    assert activity["follow_up_done"] is False
    r = api.c.patch(f"/api/activities/{activity['id']}", json={"follow_up_done": True})
    assert r.status_code == 422


def test_mark_follow_up_done_and_edit_and_clear(api):
    org = api.org()
    contact = api.contact(org["id"])
    activity = api.activity(contact_id=contact["id"], follow_up_date=days(-2))
    assert activity["overdue"] is True
    done = api.c.patch(f"/api/activities/{activity['id']}", json={"follow_up_done": True}).json()
    assert done["follow_up_done"] is True and done["overdue"] is False
    cleared = api.c.patch(f"/api/activities/{activity['id']}", json={"follow_up_date": None}).json()
    assert cleared["follow_up_date"] is None and cleared["follow_up_done"] is False
    edited = api.c.patch(f"/api/activities/{activity['id']}", json={"description": "Changed", "type": "call"}).json()
    assert edited["description"] == "Changed" and edited["type"] == "call"


def test_errors_are_plain_english_strings_for_not_found_and_rules(api):
    assert api.c.get("/api/organizations/999").json() == {"detail": "Organization not found."}
    assert api.c.get("/api/contacts/999").json() == {"detail": "Contact not found."}
    assert api.c.get("/api/deals/999").json() == {"detail": "Deal not found."}
    r = api.c.post("/api/contacts", json={"name": "A", "organization_id": 999})
    assert r.status_code == 422 and r.json()["detail"] == "That organization does not exist."
    r = api.c.post("/api/activities", json={"type": "note", "description": "x", "deal_id": 999})
    assert r.json()["detail"] == "That deal does not exist."


def test_organization_patch_updates_only_sent_fields(api):
    org = api.org("Old", website="old.example", industry="Retail")
    r = api.c.patch(f"/api/organizations/{org['id']}", json={"name": "New"})
    assert r.json()["name"] == "New" and r.json()["website"] == "old.example"
    assert api.c.patch(f"/api/organizations/{org['id']}", json={"name": ""}).status_code == 422
