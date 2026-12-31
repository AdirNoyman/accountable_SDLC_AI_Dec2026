from sqlalchemy import Connection, func, select
from sqlalchemy import delete as sql_delete

from .. import schemas
from ..errors import NotFound
from ..tables import activities, contacts, deals, organizations
from . import deals as deal_service
from .common import OPEN_STAGES, count, stamp


def _row(row) -> dict:
    return dict(row._mapping)


def get_row(conn: Connection, org_id: int) -> dict:
    row = conn.execute(select(organizations).where(organizations.c.id == org_id)).first()
    if row is None:
        raise NotFound("Organization")
    return _row(row)


def list_all(conn: Connection) -> list[dict]:
    contact_counts = dict(
        conn.execute(select(contacts.c.organization_id, func.count()).group_by(contacts.c.organization_id)).all()
    )
    open_counts = dict(
        conn.execute(
            select(deals.c.organization_id, func.count())
            .where(deals.c.stage.in_(OPEN_STAGES))
            .group_by(deals.c.organization_id)
        ).all()
    )
    result = []
    for row in conn.execute(select(organizations).order_by(organizations.c.name)):
        item = _row(row)
        item["contact_count"] = contact_counts.get(item["id"], 0)
        item["open_deal_count"] = open_counts.get(item["id"], 0)
        result.append(item)
    return result


def read(conn: Connection, org_id: int) -> dict:
    from . import contacts as contact_service

    item = get_row(conn, org_id)
    item["contacts"] = contact_service.list_all(conn, organization_id=org_id)
    item["deals"] = deal_service.list_all(conn, organization_id=org_id)
    item["contact_count"] = len(item["contacts"])
    item["open_deal_count"] = sum(1 for d in item["deals"] if d["stage"] in OPEN_STAGES)
    return item


def create(conn: Connection, data: schemas.OrganizationIn) -> dict:
    result = conn.execute(organizations.insert().values(**data.model_dump(), created_at=stamp()))
    return read(conn, result.inserted_primary_key[0])


def update(conn: Connection, org_id: int, data: schemas.OrganizationPatch) -> dict:
    get_row(conn, org_id)
    values = data.model_dump(exclude_unset=True, exclude_none=True)
    if values:
        conn.execute(organizations.update().where(organizations.c.id == org_id).values(**values))
    return read(conn, org_id)


def _ids(conn: Connection, org_id: int):
    contact_ids = [r[0] for r in conn.execute(select(contacts.c.id).where(contacts.c.organization_id == org_id))]
    deal_ids = [r[0] for r in conn.execute(select(deals.c.id).where(deals.c.organization_id == org_id))]
    return contact_ids, deal_ids


def delete_impact(conn: Connection, org_id: int) -> dict:
    org = get_row(conn, org_id)
    contact_ids, deal_ids = _ids(conn, org_id)
    n_activities = count(conn, activities, activities.c.contact_id.in_(contact_ids)) + count(
        conn, activities, activities.c.deal_id.in_(deal_ids)
    )
    return {"name": org["name"], "contacts": len(contact_ids), "deals": len(deal_ids), "activities": n_activities}


def delete(conn: Connection, org_id: int) -> dict:
    impact = delete_impact(conn, org_id)
    contact_ids, deal_ids = _ids(conn, org_id)
    stages = {r[0] for r in conn.execute(select(deals.c.stage).where(deals.c.organization_id == org_id))}
    conn.execute(sql_delete(activities).where(activities.c.contact_id.in_(contact_ids)))
    conn.execute(sql_delete(activities).where(activities.c.deal_id.in_(deal_ids)))
    conn.execute(sql_delete(deals).where(deals.c.organization_id == org_id))
    conn.execute(sql_delete(contacts).where(contacts.c.organization_id == org_id))
    conn.execute(sql_delete(organizations).where(organizations.c.id == org_id))
    for stage in stages:
        deal_service.renumber(conn, stage)
    return impact
