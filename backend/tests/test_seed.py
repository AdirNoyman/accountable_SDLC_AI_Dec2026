import json
import subprocess
import sys

from fastapi.testclient import TestClient
from sqlalchemy import func, select

from app import seed
from app.db import ROOT, make_engine
from app.main import create_app
from app.tables import activities, contacts, deals, organizations


def snapshot(engine):
    with engine.connect() as conn:
        return {
            "orgs": conn.execute(select(func.count()).select_from(organizations)).scalar_one(),
            "contacts": conn.execute(select(func.count()).select_from(contacts)).scalar_one(),
            "deals": conn.execute(select(func.count()).select_from(deals)).scalar_one(),
            "activities": conn.execute(select(func.count()).select_from(activities)).scalar_one(),
        }


def test_seed_twice_has_the_same_shape(engine):
    seed.seed_data(engine)
    first = snapshot(engine)
    seed.seed_data(engine)
    assert snapshot(engine) == first


def test_seed_meets_the_minimum_counts(engine, client):
    seed.seed_data(engine)
    snap = snapshot(engine)
    assert snap["orgs"] >= 12 and snap["contacts"] >= 30 and snap["deals"] >= 25 and snap["activities"] >= 50
    orgs = client.get("/api/organizations").json()
    assert len({o["industry"] for o in orgs}) >= 6
    assert {c["status"] for c in client.get("/api/contacts").json()} == {"lead", "qualified", "customer"}
    all_deals = client.get("/api/deals").json()
    assert {d["stage"] for d in all_deals} == {"New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"}
    assert 3 <= sum(d["late"] for d in all_deals) <= 4
    d = client.get("/api/dashboard").json()
    assert sum(1 for m in d["monthly"] if m["deals"] > 0) >= 8  # wins spread over the year
    assert d["overdue_count"] >= 4
    assert sum(1 for f in d["follow_ups"] if not f["overdue"]) >= 4
    assert any(not x["late"] and x["stage"] in ("New", "Qualified") and x["close_date"] > d["today"] for x in all_deals)


def test_seed_replaces_existing_data(engine, api):
    api.org("Mine only")
    seed.seed_data(engine)
    names = [o["name"] for o in api.c.get("/api/organizations").json()]
    assert "Mine only" not in names and len(names) == 12


def test_new_database_is_seeded_on_first_start_but_not_on_the_next(db_file):
    engine = make_engine()
    with TestClient(create_app(engine)) as client:  # runs the startup
        assert len(client.get("/api/organizations").json()) == 12
        for org in client.get("/api/organizations").json():
            client.delete(f"/api/organizations/{org['id']}")
    with TestClient(create_app(make_engine())) as client:  # restart on the same file
        assert client.get("/api/organizations").json() == []


def test_seed_command_replaces_data_in_the_file_named_by_the_environment(db_file, engine, api):
    api.org("Temporary")
    result = subprocess.run(
        [sys.executable, "-m", "app.seed"],
        cwd=ROOT / "backend",
        env={"ACCOUNTABLE_DB": str(db_file), "PATH": ""},
        capture_output=True,
        text=True,
    )
    assert result.returncode == 0, result.stderr
    assert snapshot(engine)["orgs"] == 12


def test_the_test_database_is_not_the_users_database(db_file, engine):
    from app.db import DEFAULT_DB

    assert str(engine.url.database) == str(db_file)
    assert str(db_file) != str(DEFAULT_DB)
