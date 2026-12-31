from fastapi import APIRouter, Depends
from sqlalchemy import Connection

from .. import schemas
from ..services import deals as service
from .deps import get_conn

router = APIRouter(prefix="/deals", tags=["deals"])


@router.get("")
def list_deals(conn: Connection = Depends(get_conn)):
    return service.list_all(conn)


@router.post("", status_code=201)
def create_deal(data: schemas.DealIn, conn: Connection = Depends(get_conn)):
    return service.create(conn, data)


@router.get("/{deal_id}")
def read_deal(deal_id: int, conn: Connection = Depends(get_conn)):
    return service.get(conn, deal_id)


@router.patch("/{deal_id}")
def update_deal(deal_id: int, data: schemas.DealPatch, conn: Connection = Depends(get_conn)):
    return service.update(conn, deal_id, data)


@router.post("/{deal_id}/move")
def move_deal(deal_id: int, data: schemas.MoveIn, conn: Connection = Depends(get_conn)):
    return service.move(conn, deal_id, data.stage, data.index)


@router.get("/{deal_id}/delete-impact")
def deal_delete_impact(deal_id: int, conn: Connection = Depends(get_conn)):
    return service.delete_impact(conn, deal_id)


@router.delete("/{deal_id}")
def delete_deal(deal_id: int, conn: Connection = Depends(get_conn)):
    return service.delete(conn, deal_id)
