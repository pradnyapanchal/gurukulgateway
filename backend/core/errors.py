class ApiError(Exception):
    """Port of AppError. Rendered as {success:false, message, details?} by ApiErrorMiddleware."""

    def __init__(self, status: int, message: str, details=None):
        super().__init__(message)
        self.status = status
        self.message = message
        self.details = details
