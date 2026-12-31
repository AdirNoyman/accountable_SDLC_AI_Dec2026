from datetime import date, datetime, timedelta

import pytest
from fastapi.testclient import TestClient

from app import clock
from app.db import ROOT, init_db, make_engine
from app.main import create_app

TODAY = date(2026, 6, 15)


@pytest.fixture(autouse=True)
def fixed_today(monkeypatch):
    """Every test sees the same day, so date rules do not depend on when the suite runs."""
    monkeypatch.setattr(clock, "today", lambda: TODAY)
    monkeypatch.setattr(clock, "now", lambda: datetime(2026, 6, 15, 10, 30, 0))


@pytest.fixture()
def db_file(tmp_path, monkeypatch):
    path = tmp_path / "test.db"
    monkeypatch.setenv("ACCOUNTABLE_DB", str(path))
    return path


@pytest.fixture()
def engine(db_file):
    engine = make_engine()  # reads ACCOUNTABLE_DB, never data/accountable.db
    init_db(engine)
    return engine


@pytest.fixture()
def client(engine):
    return TestClient(create_app(engine))


class Api:
    """Small helpers so tests read as a story."""

    def __init__(self, client: TestClient):
        self.c = client

    def org(self, name="Acme", **kw):
        r = self.c.post("/api/organizations", json={"name": name, **kw})
        assert r.status_code == 201, r.text
        return r.json()

    def contact(self, org_id, name="Ann", **kw):
        r = self.c.post("/api/contacts", json={"name": name, "organization_id": org_id, **kw})
        assert r.status_code == 201, r.text
        return r.json()

    def deal(self, org_id, name="Deal", **kw):
        body = {"name": name, "organization_id": org_id, "value": 1000, **kw}
        r = self.c.post("/api/deals", json=body)
        assert r.status_code == 201, r.text
        return r.json()

    def activity(self, **kw):
        body = {"type": "note", "description": "Hello", **kw}
        r = self.c.post("/api/activities", json=body)
        assert r.status_code == 201, r.text
        return r.json()

    def deals_in(self, stage):
        return [d for d in self.c.get("/api/deals").json() if d["stage"] == stage]

    def order(self, stage):
        return [d["name"] for d in self.deals_in(stage)]


@pytest.fixture()
def api(client):
    return Api(client)


def days(n: int) -> str:
    return (TODAY + timedelta(days=n)).isoformat()
