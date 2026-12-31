from datetime import timedelta

from sqlalchemy import Connection, func, select
from sqlalchemy import delete as sql_delete

from .. import clock, schemas
from ..errors import NotFound, ServiceError
from ..tables import activities, contacts, deals, organizations
from .common import OPEN_STAGES, PROBABILITY, STAGES, count, iso, stamp


def is_late(stage: str, close_date: str) -> bool:
    """R-8: open deals whose close date is before today."""
    return stage in OPEN_STAGES and close_date < clock.today().isoformat()


def _query():
    return (
        select(
            deals,
            organizations.c.name.label("organization_name"),
            contacts.c.name.label("contact_name"),
        )
        .join(organizations, organizations.c.id == deals.c.organization_id)
        .outerjoin(contacts, contacts.c.id == deals.c.contact_id)
    )


def _dict(row) -> dict:
    item = dict(row._mapping)
    item["late"] = is_late(item["stage"], item["close_date"])
    return item


def get(conn: Connection, deal_id: int) -> dict:
    row = conn.execute(_query().where(deals.c.id == deal_id)).first()
    if row is None:
        raise NotFound("Deal")
    return _dict(row)


def list_all(
    conn: Connection,
    organization_id: int | None = None,
    contact_id: int | None = None,
    stage: str | None = None,
) -> list[dict]:
    query = _query()
    if organization_id is not None:
        query = query.where(deals.c.organization_id == organization_id)
    if contact_id is not None:
        query = query.where(deals.c.contact_id == contact_id)
    if stage is not None:
        query = query.where(deals.c.stage == stage)
    return [_dict(r) for r in conn.execute(query.order_by(deals.c.position, deals.c.id))]


# --- ordering ---------------------------------------------------------------

def _column_ids(conn: Connection, stage: str, exclude: int | None = None) -> list[int]:
    query = select(deals.c.id).where(deals.c.stage == stage)
    if exclude is not None:
        query = query.where(deals.c.id != exclude)
    return [r[0] for r in conn.execute(query.order_by(deals.c.position, deals.c.id))]


def _write_positions(conn: Connection, ordered_ids: list[int]) -> None:
    for position, deal_id in enumerate(ordered_ids):
        conn.execute(deals.update().where(deals.c.id == deal_id).values(position=position))


def renumber(conn: Connection, stage: str) -> None:
    """Make positions in a column 0..n-1 with no gaps, keeping the current order."""
    _write_positions(conn, _column_ids(conn, stage))


# --- rules ------------------------------------------------------------------

def _check_org_and_contact(conn: Connection, org_id: int, contact_id: int | None) -> None:
    if conn.execute(select(organizations.c.id).where(organizations.c.id == org_id)).first() is None:
        raise ServiceError("That organization does not exist.", 422)
    if contact_id is not None:
        row = conn.execute(select(contacts.c.organization_id).where(contacts.c.id == contact_id)).first()
        if row is None:
            raise ServiceError("That contact does not exist.", 422)
        if row[0] != org_id:
            raise ServiceError("The contact must belong to the deal's organization.", 422)


def _log_stage_change(conn: Connection, deal_id: int, old: str, new: str) -> None:
    now = stamp()
    conn.execute(
        activities.insert().values(
            type="stage_change",
            deal_id=deal_id,
            description=f"Moved from {old} to {new}",
            occurred_at=now,
            follow_up_date=None,
            follow_up_done=False,
            created_at=now,
        )
    )


def _apply_stage_change(
    conn: Connection,
    deal: dict,
    new_stage: str,
    index: int | None = None,
    probability: int | None = None,
    close_date: str | None = None,
) -> dict:
    """R-5 to R-7: new probability, Won/Lost close date, a timeline entry, and a place in the new column."""
    old_stage = deal["stage"]
    values = {"stage": new_stage, "probability": PROBABILITY[new_stage] if probability is None else probability}
    if new_stage in ("Won", "Lost"):
        values["close_date"] = close_date or clock.today().isoformat()
    elif close_date:
        values["close_date"] = close_date
    conn.execute(deals.update().where(deals.c.id == deal["id"]).values(**values))
    target = _column_ids(conn, new_stage, exclude=deal["id"])
    target.insert(len(target) if index is None else max(0, min(index, len(target))), deal["id"])
    _write_positions(conn, target)
    renumber(conn, old_stage)
    _log_stage_change(conn, deal["id"], old_stage, new_stage)
    return values


# --- operations -------------------------------------------------------------

def create(conn: Connection, data: schemas.DealIn) -> dict:
    _check_org_and_contact(conn, data.organization_id, data.contact_id)
    position = conn.execute(
        select(func.coalesce(func.max(deals.c.position) + 1, 0)).where(deals.c.stage == data.stage)
    ).scalar_one()
    result = conn.execute(
        deals.insert().values(
            name=data.name,
            organization_id=data.organization_id,
            contact_id=data.contact_id,
            stage=data.stage,
            value=data.value,
            probability=PROBABILITY[data.stage] if data.probability is None else data.probability,
            close_date=iso(data.close_date) or (clock.today() + timedelta(days=30)).isoformat(),
            position=position,
            created_at=stamp(),
        )
    )
    return get(conn, result.inserted_primary_key[0])


def update(conn: Connection, deal_id: int, data: schemas.DealPatch) -> dict:
    deal = get(conn, deal_id)
    sent = data.model_dump(exclude_unset=True)
    values = {k: v for k, v in sent.items() if v is not None or k == "contact_id"}
    if "close_date" in values:
        values["close_date"] = iso(values["close_date"])

    org_id = values.get("organization_id", deal["organization_id"])
    contact_id = values["contact_id"] if "contact_id" in values else deal["contact_id"]
    _check_org_and_contact(conn, org_id, contact_id)

    new_stage = values.pop("stage", None)
    if new_stage is not None and new_stage != deal["stage"]:
        # A value in the same request only counts when it differs from the stored one (the edit form sends everything).
        probability = values.pop("probability", None)
        if probability == deal["probability"]:
            probability = None
        close_date = values.pop("close_date", None)
        if close_date == deal["close_date"]:
            close_date = None
        if values:
            conn.execute(deals.update().where(deals.c.id == deal_id).values(**values))
        _apply_stage_change(conn, deal, new_stage, None, probability, close_date)
    elif values:
        conn.execute(deals.update().where(deals.c.id == deal_id).values(**values))
    return get(conn, deal_id)


def move(conn: Connection, deal_id: int, stage: str, index: int) -> list[dict]:
    """Drag and drop: place a deal at an index in a column, changing stage when the column differs."""
    deal = get(conn, deal_id)
    old_stage = deal["stage"]
    if stage == old_stage:
        ordered = _column_ids(conn, stage, exclude=deal_id)
        ordered.insert(max(0, min(index, len(ordered))), deal_id)
        _write_positions(conn, ordered)
    else:
        _apply_stage_change(conn, deal, stage, index)
    touched = [stage] if stage == old_stage else [old_stage, stage]
    return [d for s in touched for d in list_all(conn, stage=s)]


def delete_impact(conn: Connection, deal_id: int) -> dict:
    deal = get(conn, deal_id)
    return {"name": deal["name"], "activities": count(conn, activities, activities.c.deal_id == deal_id)}


def delete(conn: Connection, deal_id: int) -> dict:
    impact = delete_impact(conn, deal_id)
    stage = get(conn, deal_id)["stage"]
    conn.execute(sql_delete(activities).where(activities.c.deal_id == deal_id))
    conn.execute(sql_delete(deals).where(deals.c.id == deal_id))
    renumber(conn, stage)
    return impact


__all__ = ["STAGES"]
