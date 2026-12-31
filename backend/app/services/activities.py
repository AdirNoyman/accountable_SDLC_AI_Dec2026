from sqlalchemy import Connection, delete, select

from .. import clock, schemas
from ..errors import NotFound, ServiceError
from ..tables import activities, contacts, deals
from .common import iso, stamp, to_local_naive


def _query():
    return (
        select(
            activities,
            contacts.c.name.label("contact_name"),
            deals.c.name.label("deal_name"),
        )
        .outerjoin(contacts, contacts.c.id == activities.c.contact_id)
        .outerjoin(deals, deals.c.id == activities.c.deal_id)
    )


def _dict(row) -> dict:
    item = dict(row._mapping)
    item["parent_type"] = "contact" if item["contact_id"] is not None else "deal"
    item["parent_id"] = item["contact_id"] if item["contact_id"] is not None else item["deal_id"]
    item["parent_name"] = item["contact_name"] if item["contact_id"] is not None else item["deal_name"]
    item["overdue"] = bool(
        item["follow_up_date"] and not item["follow_up_done"] and item["follow_up_date"] < clock.today().isoformat()
    )
    return item


def get(conn: Connection, activity_id: int) -> dict:
    row = conn.execute(_query().where(activities.c.id == activity_id)).first()
    if row is None:
        raise NotFound("Activity")
    return _dict(row)


def list_all(
    conn: Connection,
    contact_id: int | None = None,
    deal_id: int | None = None,
    recent: int | None = None,
) -> list[dict]:
    query = _query()
    if contact_id is not None:
        query = query.where(activities.c.contact_id == contact_id)
    if deal_id is not None:
        query = query.where(activities.c.deal_id == deal_id)
    query = query.order_by(activities.c.occurred_at.desc(), activities.c.id.desc())
    if recent:
        query = query.limit(recent)
    return [_dict(r) for r in conn.execute(query)]


def create(conn: Connection, data: schemas.ActivityIn) -> dict:
    if (data.contact_id is None) == (data.deal_id is None):
        raise ServiceError("An activity belongs to a contact or a deal, not both and not neither.", 422)
    if data.contact_id is not None:
        if conn.execute(select(contacts.c.id).where(contacts.c.id == data.contact_id)).first() is None:
            raise ServiceError("That contact does not exist.", 422)
    elif conn.execute(select(deals.c.id).where(deals.c.id == data.deal_id)).first() is None:
        raise ServiceError("That deal does not exist.", 422)
    occurred = to_local_naive(data.occurred_at) if data.occurred_at else clock.now()
    result = conn.execute(
        activities.insert().values(
            type=data.type,
            contact_id=data.contact_id,
            deal_id=data.deal_id,
            description=data.description,
            occurred_at=occurred.isoformat(timespec="seconds"),
            follow_up_date=iso(data.follow_up_date),
            follow_up_done=data.follow_up_done if data.follow_up_date else False,
            created_at=stamp(),
        )
    )
    return get(conn, result.inserted_primary_key[0])


def update(conn: Connection, activity_id: int, data: schemas.ActivityPatch) -> dict:
    current = get(conn, activity_id)
    if current["type"] == "stage_change":
        raise ServiceError("Stage changes are recorded automatically and cannot be edited.", 422)
    sent = data.model_dump(exclude_unset=True)
    values = {k: v for k, v in sent.items() if v is not None or k == "follow_up_date"}
    if "occurred_at" in values:
        values["occurred_at"] = to_local_naive(values["occurred_at"]).isoformat(timespec="seconds")
    if "follow_up_date" in values:
        values["follow_up_date"] = iso(values["follow_up_date"])
        if values["follow_up_date"] is None:
            values["follow_up_done"] = False
    if values.get("follow_up_done") and not (values.get("follow_up_date") or current["follow_up_date"]):
        raise ServiceError("There is no follow-up to mark as done.", 422)
    if values:
        conn.execute(activities.update().where(activities.c.id == activity_id).values(**values))
    return get(conn, activity_id)


def delete_one(conn: Connection, activity_id: int) -> None:
    get(conn, activity_id)
    conn.execute(delete(activities).where(activities.c.id == activity_id))
