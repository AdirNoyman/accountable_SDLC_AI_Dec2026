"""The server's idea of today and now. One place, so tests can fix the date."""

from datetime import date, datetime


def today() -> date:
    return date.today()


def now() -> datetime:
    return datetime.now().replace(microsecond=0)
