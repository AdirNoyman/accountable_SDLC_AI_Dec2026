from fastapi import APIRouter, Depends
from sqlalchemy import Connection

from ..services import dashboard as service
from .deps import get_conn

router = APIRouter(tags=["dashboard"])


@router.get("/dashboard")
def read_dashboard(conn: Connection = Depends(get_conn)):
    return service.build(conn)
