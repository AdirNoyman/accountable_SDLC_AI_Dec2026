class ServiceError(Exception):
    """A rule violation or missing record, with a plain-English message for the UI."""

    def __init__(self, detail: str, status: int = 400):
        super().__init__(detail)
        self.detail = detail
        self.status = status


class NotFound(ServiceError):
    def __init__(self, what: str):
        super().__init__(f"{what} not found.", 404)
