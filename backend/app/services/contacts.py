from sqlalchemy import Connection, select
from sqlalchemy import delete as sql_delete

from .. import schemas
from ..errors import NotFound, ServiceError
from ..tables import activities, contacts, deals, organizations
from . import deals as deal_service
from .common import count, stamp


def get_row(conn: Connection, contact_id: int) -> dict:
    row = conn.execute(
        select(contacts, organizations.c.name.label("organization_name")).join(
            organizations, organizations.c.id == contacts.c.organization_id
        ).where(contacts.c.id == contact_id)
    ).first()
    if row is None:
        raise NotFound("Contact")
    return dict(row._mapping)


def list_all(conn: Connection, status: str | None = None, organization_id: int | None = None) -> list[dict]:
    query = select(contacts, organizations.c.name.label("organization_name")).join(
        organizations, organizations.c.id == contacts.c.organization_id
    )
    if status:
        query = query.where(contacts.c.status == status)
    if organization_id is not None:
        query = query.where(contacts.c.organization_id == organization_id)
    return [dict(r._mapping) for r in conn.execute(query.order_by(contacts.c.name))]


def read(conn: Connection, contact_id: int) -> dict:
    item = get_row(conn, contact_id)
    item["deals"] = deal_service.list_all(conn, contact_id=contact_id)
    return item


def _check_org(conn: Connection, org_id: int) -> None:
    if conn.execute(select(organizations.c.id).where(organizations.c.id == org_id)).first() is None:
        raise ServiceError("That organization does not exist.", 422)


def create(conn: Connection, data: schemas.ContactIn) -> dict:
    _check_org(conn, data.organization_id)
    result = conn.execute(contacts.insert().values(**data.model_dump(), created_at=stamp()))
    return read(conn, result.inserted_primary_key[0])


def update(conn: Connection, contact_id: int, data: schemas.ContactPatch) -> dict:
    get_row(conn, contact_id)
    values = data.model_dump(exclude_unset=True, exclude_none=True)
    if "organization_id" in values:
        _check_org(conn, values["organization_id"])
        blocking = count(
            conn, deals, deals.c.contact_id == contact_id, deals.c.organization_id != values["organization_id"]
        )
        if blocking:
            raise ServiceError(
                "This contact is the main contact on a deal at their current organization. "
                "Change or clear the deal's contact before moving them.",
                422,
            )
    if values:
        conn.execute(contacts.update().where(contacts.c.id == contact_id).values(**values))
    return read(conn, contact_id)


def delete_impact(conn: Connection, contact_id: int) -> dict:
    contact = get_row(conn, contact_id)
    return {
        "name": contact["name"],
        "activities": count(conn, activities, activities.c.contact_id == contact_id),
        "deals": count(conn, deals, deals.c.contact_id == contact_id),
    }


def delete(conn: Connection, contact_id: int) -> dict:
    impact = delete_impact(conn, contact_id)
    conn.execute(sql_delete(activities).where(activities.c.contact_id == contact_id))
    conn.execute(deals.update().where(deals.c.contact_id == contact_id).values(contact_id=None))
    conn.execute(sql_delete(contacts).where(contacts.c.id == contact_id))
    return impact
