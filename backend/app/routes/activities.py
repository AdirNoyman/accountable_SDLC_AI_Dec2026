from fastapi import APIRouter, Depends
from sqlalchemy import Connection

from .. import schemas
from ..services import activities as service
from .deps import get_conn

router = APIRouter(prefix="/activities", tags=["activities"])


@router.get("")
def list_activities(
    contact_id: int | None = None,
    deal_id: int | None = None,
    recent: int | None = None,
    conn: Connection = Depends(get_conn),
):
    return service.list_all(conn, contact_id=contact_id, deal_id=deal_id, recent=recent)


@router.post("", status_code=201)
def create_activity(data: schemas.ActivityIn, conn: Connection = Depends(get_conn)):
    return service.create(conn, data)


@router.patch("/{activity_id}")
def update_activity(activity_id: int, data: schemas.ActivityPatch, conn: Connection = Depends(get_conn)):
    return service.update(conn, activity_id, data)


@router.delete("/{activity_id}", status_code=204)
def delete_activity(activity_id: int, conn: Connection = Depends(get_conn)):
    service.delete_one(conn, activity_id)
