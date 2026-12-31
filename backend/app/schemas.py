from datetime import date, datetime
from typing import Annotated, Literal

from pydantic import BaseModel, Field, StringConstraints

Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]
Text = Annotated[str, StringConstraints(strip_whitespace=True)]

Stage = Literal["New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"]
ContactStatus = Literal["lead", "qualified", "customer"]
ActivityType = Literal["note", "call", "email"]


class OrganizationIn(BaseModel):
    name: Name
    website: Text = ""
    industry: Text = ""
    notes: Text = ""


class OrganizationPatch(BaseModel):
    name: Name | None = None
    website: Text | None = None
    industry: Text | None = None
    notes: Text | None = None


class ContactIn(BaseModel):
    name: Name
    email: Text = ""
    phone: Text = ""
    job_title: Text = ""
    organization_id: int
    status: ContactStatus = "lead"


class ContactPatch(BaseModel):
    name: Name | None = None
    email: Text | None = None
    phone: Text | None = None
    job_title: Text | None = None
    organization_id: int | None = None
    status: ContactStatus | None = None


class DealIn(BaseModel):
    name: Name
    organization_id: int
    contact_id: int | None = None
    stage: Stage = "New"
    value: int = Field(ge=0)
    probability: int | None = Field(default=None, ge=0, le=100)
    close_date: date | None = None


class DealPatch(BaseModel):
    name: Name | None = None
    organization_id: int | None = None
    contact_id: int | None = None
    stage: Stage | None = None
    value: int | None = Field(default=None, ge=0)
    probability: int | None = Field(default=None, ge=0, le=100)
    close_date: date | None = None


class MoveIn(BaseModel):
    stage: Stage
    index: int = Field(ge=0)


class ActivityIn(BaseModel):
    type: ActivityType
    contact_id: int | None = None
    deal_id: int | None = None
    description: Name
    occurred_at: datetime | None = None
    follow_up_date: date | None = None
    follow_up_done: bool = False


class ActivityPatch(BaseModel):
    type: ActivityType | None = None
    description: Name | None = None
    occurred_at: datetime | None = None
    follow_up_date: date | None = None
    follow_up_done: bool | None = None
