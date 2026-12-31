import os
from pathlib import Path

from sqlalchemy import Engine, create_engine, event, inspect

from .tables import metadata

ROOT = Path(__file__).resolve().parents[2]
DEFAULT_DB = ROOT / "data" / "accountable.db"


def db_path() -> Path:
    """The database file: ACCOUNTABLE_DB if set (tests use this), else data/accountable.db."""
    env = os.environ.get("ACCOUNTABLE_DB")
    return Path(env) if env else DEFAULT_DB


def make_engine(path: Path | str | None = None) -> Engine:
    path = Path(path) if path else db_path()
    path.parent.mkdir(parents=True, exist_ok=True)
    engine = create_engine(f"sqlite:///{path}", connect_args={"check_same_thread": False})

    @event.listens_for(engine, "connect")
    def _foreign_keys_on(dbapi_conn, _record):
        cur = dbapi_conn.cursor()
        cur.execute("PRAGMA foreign_keys=ON")
        cur.close()

    return engine


def init_db(engine: Engine) -> bool:
    """Create the tables. Returns True when the database was new (no tables yet)."""
    is_new = not inspect(engine).has_table("organizations")
    metadata.create_all(engine)
    return is_new
