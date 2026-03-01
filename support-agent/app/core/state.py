from enum import Enum


class SessionState(str, Enum):
    WAITING_FOR_QUERY = "WAITING_FOR_QUERY"
    WAITING_FOR_DOCS = "WAITING_FOR_DOCS"
    PROCESSING = "PROCESSING"
    COMPLETE = "COMPLETE"
