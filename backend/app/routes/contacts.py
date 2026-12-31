from fastapi import APIRouter, Depends
from sqlalchemy import Connection

from .. import schemas
from ..services import contacts as service
from .deps import get_conn

router = APIRouter(prefix="/contacts", tags=["contacts"])


@router.get("")
def list_contacts(status: schemas.ContactStatus | None = None, conn: Connection = Depends(get_conn)):
    return service.list_all(conn, status=status)


@router.post("", status_code=201)
def create_contact(data: schemas.ContactIn, conn: Connection = Depends(get_conn)):
    return service.create(conn, data)


@router.get("/{contact_id}")
def read_contact(contact_id: int, conn: Connection = Depends(get_conn)):
    return service.read(conn, contact_id)


@router.patch("/{contact_id}")
def update_contact(contact_id: int, data: schemas.ContactPatch, conn: Connection = Depends(get_conn)):
    return service.update(conn, contact_id, data)


@router.get("/{contact_id}/delete-impact")
def contact_delete_impact(contact_id: int, conn: Connection = Depends(get_conn)):
    return service.delete_impact(conn, contact_id)


@router.delete("/{contact_id}")
def delete_contact(contact_id: int, conn: Connection = Depends(get_conn)):
    return service.delete(conn, contact_id)
