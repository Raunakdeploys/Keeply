from datetime import datetime, timezone
from typing import Literal
import uuid

from pydantic import BaseModel, Field


def new_id() -> str:
    return str(uuid.uuid4())


class Money(BaseModel):
    amount_minor: int
    currency: str = "INR"


WarrantyType = Literal["manufacturer", "seller", "extended", "parts", "other"]


class Warranty(BaseModel):
    id: str = Field(default_factory=new_id)
    type: WarrantyType = "manufacturer"
    start_date: str
    duration_months: int
    end_date: str
    end_date_source: Literal["invoice", "user", "calculated"] = "calculated"
    notes: str | None = None


class Item(BaseModel):
    id: str = Field(default_factory=new_id)
    name: str
    brand: str | None = None
    model: str | None = None
    serial_number: str | None = None
    category: str | None = None
    price: Money | None = None
    return_deadline: str | None = None
    return_deadline_source: Literal["invoice", "user", "calculated"] | None = None
    warranties: list[Warranty] = []
    coverage_status: Literal["active", "expiring", "expired", "unknown"] = "unknown"


class FileRecord(BaseModel):
    id: str = Field(default_factory=new_id)
    filename: str
    content_type: str
    size_bytes: int
    uploaded_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class Purchase(BaseModel):
    id: str = Field(default_factory=new_id)
    version: int = 1
    seller: str
    invoice_number: str | None = None
    purchase_date: str
    total: Money
    notes: str | None = None
    items: list[Item] = []
    files: list[FileRecord] = []
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class ItemCreate(BaseModel):
    name: str
    category: str | None = None
    price_amount_minor: int | None = None
    return_deadline: str | None = None
    warranty_months: int | None = None


class PurchaseCreate(BaseModel):
    seller: str
    invoice_number: str | None = None
    purchase_date: str
    total: Money
    notes: str | None = None
    items: list[ItemCreate] = []


class PurchasePatch(BaseModel):
    seller: str | None = None
    invoice_number: str | None = None
    purchase_date: str | None = None
    total: Money | None = None
    notes: str | None = None
    version: int


class PurchaseList(BaseModel):
    data: list[Purchase]
    page: int
    page_size: int
    total: int


class DueItem(BaseModel):
    item_id: str
    purchase_id: str
    name: str
    kind: Literal["warranty", "return"]
    due_date: str
    days_left: int


class DashboardCounts(BaseModel):
    purchases: int
    items: int
    active: int
    expiring: int
    expired: int


class Dashboard(BaseModel):
    expiring_soon: list[DueItem]
    recent: list[Purchase]
    counts: DashboardCounts


class Notification(BaseModel):
    id: str = Field(default_factory=new_id)
    title: str
    body: str
    link: str = "/app"
    read: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class NotificationSettings(BaseModel):
    email_enabled: bool = True
    in_app_enabled: bool = True
    warranty_days: list[int] = [30, 7]
    return_days: list[int] = [2]


class User(BaseModel):
    id: str = "demo-user"
    email: str = "riya.sharma@example.com"
    name: str = "Riya Sharma"
    avatar_url: str | None = None
    email_verified: bool = True
    auth_methods: list[str] = ["password"]
    timezone: str = "Asia/Kolkata"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class Health(BaseModel):
    status: str
    version: str
