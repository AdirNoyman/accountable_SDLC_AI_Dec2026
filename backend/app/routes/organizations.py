from fastapi import APIRouter, Depends
from sqlalchemy import Connection

from .. import schemas
from ..services import organizations as service
from .deps import get_conn

router = APIRouter(prefix="/organizations", tags=["organizations"])


@router.get("")
def list_organizations(conn: Connection = Depends(get_conn)):
    return service.list_all(conn)


@router.post("", status_code=201)
def create_organization(data: schemas.OrganizationIn, conn: Connection = Depends(get_conn)):
    return service.create(conn, data)


@router.get("/{org_id}")
def read_organization(org_id: int, conn: Connection = Depends(get_conn)):
    return service.read(conn, org_id)


@router.patch("/{org_id}")
def update_organization(org_id: int, data: schemas.OrganizationPatch, conn: Connection = Depends(get_conn)):
    return service.update(conn, org_id, data)


@router.get("/{org_id}/delete-impact")
def organization_delete_impact(org_id: int, conn: Connection = Depends(get_conn)):
    return service.delete_impact(conn, org_id)


@router.delete("/{org_id}")
def delete_organization(org_id: int, conn: Connection = Depends(get_conn)):
    return service.delete(conn, org_id)
