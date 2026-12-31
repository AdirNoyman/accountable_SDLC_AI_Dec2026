from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from sqlalchemy import Engine

from .db import make_engine
from .errors import ServiceError
from .routes import activities, contacts, dashboard, deals, organizations
from .seed import ensure_seeded_if_new, seed_data

FIELD_LABELS = {
    "organization_id": "Organization",
    "job_title": "Job title",
    "close_date": "Close date",
    "follow_up_date": "Follow-up date",
    "occurred_at": "Date and time",
    "contact_id": "Contact",
    "deal_id": "Deal",
}


def _plain_message(error: dict) -> str:
    field = str(error["loc"][-1]) if error["loc"] else "Value"
    label = FIELD_LABELS.get(field, field.replace("_", " ").capitalize())
    kind = error["type"]
    if kind == "missing" or kind == "string_too_short":
        return f"{label} is required."
    if kind == "greater_than_equal":
        return f"{label} must be {error['ctx']['ge']} or more."
    if kind == "less_than_equal":
        return f"{label} must be {error['ctx']['le']} or less."
    if kind in ("literal_error", "enum"):
        return f"{label} is not one of the allowed values."
    if kind.startswith("date") or kind.startswith("datetime"):
        return f"{label} is not a valid date."
    if kind in ("int_parsing", "int_type", "int_from_float"):
        return f"{label} must be a whole number."
    return f"{label} is not valid."


def create_app(engine: Engine | None = None, enable_reset: bool = False) -> FastAPI:
    engine = engine or make_engine()

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        ensure_seeded_if_new(engine)  # a new database starts with the sample data
        yield

    app = FastAPI(title="Accountable", lifespan=lifespan)
    app.state.engine = engine

    @app.exception_handler(ServiceError)
    async def service_error(_request: Request, exc: ServiceError):
        return JSONResponse({"detail": exc.detail}, status_code=exc.status)

    @app.exception_handler(RequestValidationError)
    async def validation_error(_request: Request, exc: RequestValidationError):
        messages = list(dict.fromkeys(_plain_message(e) for e in exc.errors()))
        return JSONResponse({"detail": " ".join(messages)}, status_code=422)

    @app.get("/api/health")
    def health():
        return {"status": "ok"}

    for module in (organizations, contacts, deals, activities, dashboard):
        app.include_router(module.router, prefix="/api")

    if enable_reset:  # only for the end-to-end tests, which switch it on through the environment

        @app.post("/api/dev/reset")
        def reset():
            seed_data(engine)
            return {"status": "reset"}

    return app
