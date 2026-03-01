from __future__ import annotations

from enum import Enum
from typing import Optional

from pydantic import BaseModel


class POAData(BaseModel):
    principal_name: str
    principal_address: Optional[str] = None
    agent_name: str
    poa_type: str  # "statutory" or "special"
    powers_granted: dict[str, bool]  # line letter -> initialed or not
    real_property_authorized: bool
    expiration_date: Optional[str] = None
    special_instructions: Optional[str] = None
    springing_clause: bool = False
    property_address: Optional[str] = None  # for Special POAs
    is_notarized: bool = False


class DeedData(BaseModel):
    grantor_name: str
    grantee_name: Optional[str] = None
    property_address: str
    apn: Optional[str] = None
    deed_date: str
    signature_line: str
    deed_type: str
    order_no: Optional[str] = None
    escrow_no: Optional[str] = None


class ValidationCheck(BaseModel):
    name: str
    passed: bool
    detail: str


class EventLogEntry(BaseModel):
    timestamp: str
    actor: str
    action: str
    severity: str  # "info", "warning", "error"


class AutoFix(BaseModel):
    field: str
    current: str
    corrected: str


class StatusEnum(str, Enum):
    PASS = "PASS"
    WARNING = "WARNING"
    FAIL = "FAIL"


class ErrorTypeEnum(str, Enum):
    NONE = "NONE"
    MISSING_POWER = "MISSING_POWER"
    ADDRESS_MISMATCH = "ADDRESS_MISMATCH"
    EXPIRED_POA = "EXPIRED_POA"
    SPRINGING_CLAUSE = "SPRINGING_CLAUSE"
    SIGNATURE_FORMAT = "SIGNATURE_FORMAT"


class ValidationResult(BaseModel):
    status: StatusEnum
    error_type: ErrorTypeEnum
    title: str
    message: str
    checklist: list[ValidationCheck]
    auto_fix: Optional[AutoFix] = None
    event_log: list[EventLogEntry]
    poa_data: Optional[POAData] = None
    deed_data: Optional[DeedData] = None
