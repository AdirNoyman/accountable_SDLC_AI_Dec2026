from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    ForeignKey,
    Integer,
    MetaData,
    String,
    Table,
    Text,
)

metadata = MetaData()

organizations = Table(
    "organizations",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String, nullable=False),
    Column("website", String, nullable=False, default=""),
    Column("industry", String, nullable=False, default=""),
    Column("notes", Text, nullable=False, default=""),
    Column("created_at", String, nullable=False),
)

contacts = Table(
    "contacts",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String, nullable=False),
    Column("email", String, nullable=False, default=""),
    Column("phone", String, nullable=False, default=""),
    Column("job_title", String, nullable=False, default=""),
    Column("organization_id", Integer, ForeignKey("organizations.id"), nullable=False),
    Column("status", String, nullable=False, default="lead"),
    Column("created_at", String, nullable=False),
    CheckConstraint("status in ('lead', 'qualified', 'customer')", name="contact_status"),
)

deals = Table(
    "deals",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String, nullable=False),
    Column("organization_id", Integer, ForeignKey("organizations.id"), nullable=False),
    Column("contact_id", Integer, ForeignKey("contacts.id"), nullable=True),
    Column("stage", String, nullable=False, default="New"),
    Column("value", Integer, nullable=False),
    Column("probability", Integer, nullable=False),
    Column("close_date", String, nullable=False),
    Column("position", Integer, nullable=False, default=0),
    Column("created_at", String, nullable=False),
    CheckConstraint("value >= 0", name="deal_value"),
    CheckConstraint("probability between 0 and 100", name="deal_probability"),
    CheckConstraint(
        "stage in ('New', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost')",
        name="deal_stage",
    ),
)

activities = Table(
    "activities",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("type", String, nullable=False),
    Column("contact_id", Integer, ForeignKey("contacts.id"), nullable=True),
    Column("deal_id", Integer, ForeignKey("deals.id"), nullable=True),
    Column("description", Text, nullable=False),
    Column("occurred_at", String, nullable=False),
    Column("follow_up_date", String, nullable=True),
    Column("follow_up_done", Boolean, nullable=False, default=False),
    Column("created_at", String, nullable=False),
    CheckConstraint(
        "(contact_id is not null and deal_id is null) or (contact_id is null and deal_id is not null)",
        name="activity_one_parent",
    ),
    CheckConstraint("type in ('note', 'call', 'email', 'stage_change')", name="activity_type"),
)
