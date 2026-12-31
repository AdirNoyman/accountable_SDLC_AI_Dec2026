"""Entry point for uvicorn: `uvicorn app.asgi:app`."""

import os

from .main import create_app

app = create_app(enable_reset=os.environ.get("ACCOUNTABLE_ENABLE_RESET") == "1")
