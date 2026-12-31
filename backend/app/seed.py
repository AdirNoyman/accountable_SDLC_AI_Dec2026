"""Sample data. Every date is relative to the day the seed runs, from a fixed random seed."""

import random
from datetime import datetime, time, timedelta

from sqlalchemy import Engine, delete

from . import clock
from .db import init_db, make_engine
from .services.common import PROBABILITY
from .tables import activities, contacts, deals, organizations

ORGS = [
    ("Northwind Logistics", "northwindlogistics.example", "Logistics", "Regional freight, renewing carrier contracts each spring."),
    ("Brightwave Energy", "brightwave.example", "Energy", "Solar installer expanding into commercial roofs."),
    ("Harbor & Pine Legal", "harborpine.example", "Legal services", "Mid-size firm, partners decide together."),
    ("Meridian Health Group", "meridianhealth.example", "Healthcare", "Six clinics, one central purchasing team."),
    ("Lattice Software", "lattice.example", "Software", "Fast-growing team, buys quickly."),
    ("Copperleaf Foods", "copperleaf.example", "Food and beverage", ""),
    ("Summit Outdoor Co", "summitoutdoor.example", "Retail", "Twelve stores, seasonal buying."),
    ("Bluepeak Construction", "bluepeak.example", "Construction", ""),
    ("Ardent Education", "ardent.example", "Education", "Budget approved each January."),
    ("Kestrel Financial", "kestrelfinancial.example", "Financial services", "Compliance review needed on every purchase."),
    ("Orchard Lane Hotels", "orchardlane.example", "Hospitality", ""),
    ("Tidewater Marine", "tidewatermarine.example", "Logistics", "Port services and ship supply."),
]

# (organization index, name, job title, status)
CONTACTS = [
    (0, "Maria Alvarez", "Operations Director", "customer"),
    (0, "Tom Becker", "Procurement Lead", "qualified"),
    (0, "Priya Nair", "Finance Manager", "lead"),
    (1, "Daniel Okafor", "Managing Director", "customer"),
    (1, "Sofia Lindqvist", "Head of Sales", "qualified"),
    (2, "Henry Wallace", "Managing Partner", "qualified"),
    (2, "Grace Liu", "Office Manager", "lead"),
    (2, "Omar Haddad", "IT Manager", "lead"),
    (3, "Dr. Elena Rossi", "Chief Operating Officer", "customer"),
    (3, "Marcus Webb", "Purchasing Manager", "customer"),
    (3, "Hannah Fischer", "Clinic Administrator", "lead"),
    (4, "Jake Morrison", "CEO", "qualified"),
    (4, "Aisha Rahman", "VP Engineering", "customer"),
    (4, "Leo Kim", "Operations Manager", "lead"),
    (5, "Carla Mendes", "Plant Manager", "qualified"),
    (5, "Ben Thornton", "Finance Director", "lead"),
    (6, "Nina Petrov", "Head of Retail", "customer"),
    (6, "Sam Gallagher", "Store Operations", "qualified"),
    (6, "Tess Yamamoto", "Buyer", "lead"),
    (7, "Robert Dunn", "Owner", "customer"),
    (7, "Claire Dubois", "Project Controller", "qualified"),
    (8, "Prof. Alan Whitfield", "Dean of Administration", "qualified"),
    (8, "Rebecca Stone", "Bursar", "lead"),
    (9, "Victor Alba", "Chief Risk Officer", "qualified"),
    (9, "Jun Park", "Operations Analyst", "lead"),
    (9, "Fiona McLeod", "Head of Branch Network", "customer"),
    (10, "Isabel Romero", "General Manager", "qualified"),
    (10, "Patrick Doyle", "Facilities Manager", "lead"),
    (11, "Anders Holm", "Harbor Operations Lead", "customer"),
    (11, "Keisha Brown", "Supply Manager", "qualified"),
]

# (name, organization index, nth contact of that organization or None, stage, value, close date offset in days, probability or None)
DEALS = [
    # won, spread over the last 12 months
    ("Fleet tracking rollout", 0, 0, "Won", 48000, -12, None),
    ("Rooftop solar pilot", 1, 0, "Won", 36500, -35, None),
    ("Clinic scheduling system", 3, 0, "Won", 72000, -62, None),
    ("Platform support plan", 4, 1, "Won", 24000, -95, None),
    ("Store analytics suite", 6, 0, "Won", 31800, -128, None),
    ("Site safety reporting", 7, 0, "Won", 18500, -160, None),
    ("Branch workflow upgrade", 9, 2, "Won", 54000, -200, None),
    ("Harbor visitor management", 11, 0, "Won", 22400, -245, None),
    ("Procurement portal", 3, 1, "Won", 41000, -290, None),
    # lost
    ("Case management tool", 2, 0, "Lost", 29000, -20, None),
    ("Packaging line sensors", 5, 0, "Lost", 33000, -75, None),
    ("Guest feedback system", 10, 0, "Lost", 15000, -140, None),
    # open, late (close date has passed)
    ("Carrier contract portal", 0, 1, "Negotiation", 38000, -3, None),
    ("Commercial solar quote", 1, 1, "Proposal", 64000, -9, None),
    ("Compliance workflow", 9, 0, "Qualified", 47500, -17, None),
    ("Course booking platform", 8, 0, "New", 12500, -26, None),
    # open, due ahead
    ("Practice billing upgrade", 2, 1, "Negotiation", 26000, 6, 80),
    ("Clinic network reporting", 3, 2, "Negotiation", 58000, 14, None),
    ("Seasonal inventory planning", 6, 1, "Proposal", 27500, 21, None),
    ("Engineering onboarding tool", 4, 0, "Proposal", 43000, 33, None),
    ("Recipe cost tracking", 5, 1, "Qualified", 19000, 45, None),
    ("Subcontractor payments", 7, 1, "Qualified", 35000, 60, 30),
    ("Revenue forecasting", 4, 2, "New", 22000, 80, None),
    ("Booking engine integration", 10, 1, "New", 31000, 100, None),
    ("Port services dashboard", 11, 1, "New", 45000, 125, None),
]

NOTES = [
    "Sent the pricing summary and a short overview.",
    "Left a voicemail, will try again tomorrow.",
    "Asked about integration with their current tools.",
    "Wants references from similar customers.",
    "Budget is approved for this quarter.",
    "Decision needs sign-off from finance.",
    "Walked through the demo with two of their team.",
    "Shared the revised proposal.",
    "Introduced us to the person who runs day-to-day.",
    "Raised a concern about onboarding time.",
    "Confirmed the start date they have in mind.",
    "Asked for a discount on a two-year term.",
]
FOLLOW_UPS = [
    "Send the revised quote",
    "Call to check on the decision",
    "Email the case study",
    "Book the follow-up demo",
    "Confirm the contract details",
    "Check in after their board meeting",
    "Send the onboarding plan",
    "Ask finance about the payment terms",
]
STAGE_PATH = ["New", "Qualified", "Proposal", "Negotiation"]


def _dt(day_offset: int, hour: int, minute: int) -> str:
    day = clock.today() + timedelta(days=day_offset)
    return datetime.combine(day, time(hour, minute)).isoformat(timespec="seconds")


def seed_data(engine: Engine) -> None:
    """Replace everything with the sample data."""
    rng = random.Random(2026)
    today = clock.today()
    created = clock.now().isoformat(timespec="seconds")
    with engine.begin() as conn:
        for table in (activities, deals, contacts, organizations):
            conn.execute(delete(table))

        org_ids = []
        for name, website, industry, notes in ORGS:
            res = conn.execute(
                organizations.insert().values(
                    name=name, website=website, industry=industry, notes=notes, created_at=created
                )
            )
            org_ids.append(res.inserted_primary_key[0])

        contact_ids: list[int] = []
        by_org: dict[int, list[int]] = {}
        for org_idx, name, title, status in CONTACTS:
            slug = name.lower().replace("dr. ", "").replace("prof. ", "").replace(" ", ".")
            res = conn.execute(
                contacts.insert().values(
                    name=name,
                    email=f"{slug}@{ORGS[org_idx][1]}",
                    phone=f"+1 555 01{rng.randint(10, 99)}",
                    job_title=title,
                    organization_id=org_ids[org_idx],
                    status=status,
                    created_at=created,
                )
            )
            cid = res.inserted_primary_key[0]
            contact_ids.append(cid)
            by_org.setdefault(org_idx, []).append(cid)

        positions: dict[str, int] = {}
        deal_ids: list[tuple[int, str, int]] = []
        for name, org_idx, nth, stage, value, offset, prob in DEALS:
            position = positions.get(stage, 0)
            positions[stage] = position + 1
            res = conn.execute(
                deals.insert().values(
                    name=name,
                    organization_id=org_ids[org_idx],
                    contact_id=by_org[org_idx][nth] if nth is not None else None,
                    stage=stage,
                    value=value,
                    probability=PROBABILITY[stage] if prob is None else prob,
                    close_date=(today + timedelta(days=offset)).isoformat(),
                    position=position,
                    created_at=created,
                )
            )
            deal_ids.append((res.inserted_primary_key[0], stage, offset))

        rows = []

        def add(kind, contact_id, deal_id, text, when, follow=None, done=False):
            rows.append(
                dict(
                    type=kind,
                    contact_id=contact_id,
                    deal_id=deal_id,
                    description=text,
                    occurred_at=when,
                    follow_up_date=follow,
                    follow_up_done=done,
                    created_at=created,
                )
            )

        # automatic stage-change entries: the last move each deal made
        for deal_id, stage, offset in deal_ids:
            if stage == "New":
                continue
            if stage == "Won":
                before = "Negotiation"
            elif stage == "Lost":
                before = "Proposal"
            else:
                before = STAGE_PATH[STAGE_PATH.index(stage) - 1]
            when = offset if stage in ("Won", "Lost") else -rng.randint(3, 25)
            add("stage_change", None, deal_id, f"Moved from {before} to {stage}", _dt(when, 11, 5))

        # notes, calls and emails
        kinds = ["note", "call", "email"]
        overdue_left, soon_left, done_left = 6, 6, 4
        follow_texts = iter(rng.sample([(n, f) for n in NOTES for f in FOLLOW_UPS], 16))  # no two follow-ups read alike
        for i in range(32):
            kind = kinds[i % 3]
            on_deal = rng.random() < 0.5
            when = -rng.randint(0, 55)
            follow, done = None, False
            if overdue_left and i % 5 == 0:
                follow, overdue_left = (today + timedelta(days=-rng.randint(1, 14))).isoformat(), overdue_left - 1
                when = min(when, int((datetime.fromisoformat(follow).date() - today).days) - 2)
            elif soon_left and i % 5 == 1:
                follow, soon_left = (today + timedelta(days=rng.randint(0, 10))).isoformat(), soon_left - 1
            elif done_left and i % 5 == 2:
                follow, done, done_left = (today + timedelta(days=-rng.randint(3, 20))).isoformat(), True, done_left - 1
                when = min(when, int((datetime.fromisoformat(follow).date() - today).days) - 2)
            text = rng.choice(NOTES)
            if follow:
                note, next_step = next(follow_texts)
                text = f"{note} Next: {next_step[0].lower()}{next_step[1:]}."
            if on_deal:
                add(kind, None, rng.choice(deal_ids)[0], text, _dt(when, rng.randint(8, 17), rng.randint(0, 59)), follow, done)
            else:
                add(kind, rng.choice(contact_ids), None, text, _dt(when, rng.randint(8, 17), rng.randint(0, 59)), follow, done)

        conn.execute(activities.insert(), rows)


def ensure_seeded_if_new(engine: Engine) -> bool:
    if init_db(engine):
        seed_data(engine)
        return True
    return False


if __name__ == "__main__":
    engine = make_engine()
    init_db(engine)
    seed_data(engine)
    print(f"Sample data restored in {engine.url.database}")
