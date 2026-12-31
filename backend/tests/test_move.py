import pytest


def setup_column(api, names, stage="New"):
    org = api.org()
    return org, [api.deal(org["id"], name=n, stage=stage) for n in names]


def positions(api, stage):
    return [d["position"] for d in api.deals_in(stage)]


def move(api, deal, stage, index):
    r = api.c.post(f"/api/deals/{deal['id']}/move", json={"stage": stage, "index": index})
    assert r.status_code == 200, r.text
    return r.json()


def test_new_deal_goes_to_the_bottom_with_contiguous_positions(api):
    _, deals = setup_column(api, ["a", "b", "c"])
    assert api.order("New") == ["a", "b", "c"]
    assert positions(api, "New") == [0, 1, 2]


@pytest.mark.parametrize(
    "who, index, expected",
    [
        ("a", 2, ["b", "c", "a"]),  # last slot
        ("c", 0, ["c", "a", "b"]),  # first slot
        ("a", 1, ["b", "a", "c"]),  # middle, moving down
        ("c", 1, ["a", "c", "b"]),  # middle, moving up
        ("b", 1, ["a", "b", "c"]),  # same place
        ("a", 99, ["b", "c", "a"]),  # past the end is clamped
    ],
)
def test_move_within_a_column(api, who, index, expected):
    _, deals = setup_column(api, ["a", "b", "c"])
    deal = next(d for d in deals if d["name"] == who)
    move(api, deal, "New", index)
    assert api.order("New") == expected
    assert positions(api, "New") == [0, 1, 2]


def test_move_within_a_column_changes_nothing_else_and_logs_nothing(api):
    _, deals = setup_column(api, ["a", "b"])
    move(api, deals[0], "New", 1)
    assert api.c.get(f"/api/activities?deal_id={deals[0]['id']}").json() == []
    assert api.deals_in("New")[1]["probability"] == 10


def test_move_across_columns_renumbers_both(api):
    org, deals = setup_column(api, ["a", "b", "c"])
    q = [api.deal(org["id"], name=n, stage="Qualified") for n in ("x", "y")]
    result = move(api, deals[1], "Qualified", 1)
    assert api.order("New") == ["a", "c"]
    assert api.order("Qualified") == ["x", "b", "y"]
    assert positions(api, "New") == [0, 1]
    assert positions(api, "Qualified") == [0, 1, 2]
    # the response holds the updated deals of both columns
    assert {d["name"] for d in result} == {"a", "c", "x", "b", "y"}
    assert next(d for d in result if d["name"] == "b")["probability"] == 25


def test_move_to_first_and_last_slot_of_another_column(api):
    org, deals = setup_column(api, ["a", "b"])
    [api.deal(org["id"], name=n, stage="Proposal") for n in ("x", "y")]
    move(api, deals[0], "Proposal", 0)
    move(api, deals[1], "Proposal", 99)
    assert api.order("Proposal") == ["a", "x", "y", "b"]
    assert api.order("New") == []


def test_move_into_an_empty_column(api):
    _, deals = setup_column(api, ["a"])
    move(api, deals[0], "Negotiation", 0)
    assert api.order("Negotiation") == ["a"]


def test_repeated_moves_keep_positions_contiguous_and_unique(api):
    _, deals = setup_column(api, list("abcde"))
    stages = ["New", "Qualified", "Proposal", "New", "Negotiation", "Qualified"]
    for i in range(30):
        move(api, deals[i % 5], stages[i % 6], (i * 7) % 4)
    for stage in ("New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"):
        assert positions(api, stage) == list(range(len(api.deals_in(stage))))


def test_deal_created_in_a_stage_goes_to_its_bottom_after_moves(api):
    org, deals = setup_column(api, ["a", "b"])
    move(api, deals[0], "Proposal", 0)
    api.deal(org["id"], name="late", stage="Proposal")
    assert api.order("Proposal") == ["a", "late"]


def test_move_unknown_deal_is_a_plain_404(api):
    r = api.c.post("/api/deals/999/move", json={"stage": "Won", "index": 0})
    assert r.status_code == 404
    assert r.json()["detail"] == "Deal not found."


def test_order_survives_a_new_app_on_the_same_file(api, engine):
    from fastapi.testclient import TestClient

    from app.main import create_app

    _, deals = setup_column(api, ["a", "b", "c"])
    move(api, deals[0], "New", 2)
    other = TestClient(create_app(engine))
    assert [d["name"] for d in other.get("/api/deals").json()] == ["b", "c", "a"]
