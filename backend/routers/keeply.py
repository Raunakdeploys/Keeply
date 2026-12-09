from datetime import date, datetime, timedelta, timezone
from fastapi import APIRouter, HTTPException, Query

from lib.db import db
from models.keeply import (
    Dashboard, DashboardCounts, DueItem, Health, Item, Money, Notification,
    NotificationSettings, Purchase, PurchaseCreate, PurchaseList, PurchasePatch,
    User, Warranty,
)

router = APIRouter()


def clean(doc: dict) -> dict:
    doc.pop("_id", None)
    return doc


def as_purchase(doc: dict) -> Purchase:
    return Purchase(**clean(doc))


@router.get("/health", response_model=Health)
async def health() -> Health:
    return Health(status="ok", version="1.0.0")


@router.get("/auth/me", response_model=User)
async def me() -> User:
    return User()


@router.get("/purchases", response_model=PurchaseList)
async def list_purchases(
    q: str = "", category: str = "", status: str = "", sort: str = "-purchase_date",
    page: int = Query(1, ge=1), page_size: int = Query(20, ge=1, le=100),
) -> PurchaseList:
    docs = await db.purchases.find().sort("purchase_date", -1 if sort.startswith("-") else 1).to_list(1000)
    purchases = [as_purchase(d) for d in docs]
    if q:
        needle = q.lower()
        purchases = [p for p in purchases if needle in p.seller.lower() or any(needle in i.name.lower() for i in p.items)]
    if category:
        purchases = [p for p in purchases if any(i.category == category for i in p.items)]
    if status:
        purchases = [p for p in purchases if any(i.coverage_status == status for i in p.items)]
    start = (page - 1) * page_size
    return PurchaseList(data=purchases[start:start + page_size], page=page, page_size=page_size, total=len(purchases))


@router.post("/purchases", response_model=Purchase, status_code=201)
async def create_purchase(payload: PurchaseCreate) -> Purchase:
    items: list[Item] = []
    for raw in payload.items:
        warranties: list[Warranty] = []
        if raw.warranty_months:
            start = date.fromisoformat(payload.purchase_date)
            end = start + timedelta(days=raw.warranty_months * 30)
            warranties.append(Warranty(start_date=payload.purchase_date, duration_months=raw.warranty_months, end_date=end.isoformat()))
        items.append(Item(name=raw.name, category=raw.category, price=Money(amount_minor=raw.price_amount_minor, currency="INR") if raw.price_amount_minor is not None else None, return_deadline=raw.return_deadline, return_deadline_source="user" if raw.return_deadline else None, warranties=warranties, coverage_status="active" if warranties else "unknown"))
    purchase = Purchase(seller=payload.seller, invoice_number=payload.invoice_number, purchase_date=payload.purchase_date, total=payload.total, notes=payload.notes, items=items)
    await db.purchases.insert_one(purchase.model_dump())
    return purchase


@router.get("/purchases/{purchase_id}", response_model=Purchase)
async def get_purchase(purchase_id: str) -> Purchase:
    doc = await db.purchases.find_one({"id": purchase_id})
    if not doc:
        raise HTTPException(404, "Purchase not found")
    return as_purchase(doc)


@router.patch("/purchases/{purchase_id}", response_model=Purchase)
async def update_purchase(purchase_id: str, payload: PurchasePatch) -> Purchase:
    doc = await db.purchases.find_one({"id": purchase_id})
    if not doc:
        raise HTTPException(404, "Purchase not found")
    if doc.get("version", 1) != payload.version:
        raise HTTPException(409, "VERSION_CONFLICT")
    changes = payload.model_dump(exclude_unset=True, exclude={"version"})
    changes.update(version=payload.version + 1, updated_at=datetime.now(timezone.utc))
    await db.purchases.update_one({"id": purchase_id}, {"$set": changes})
    return as_purchase(await db.purchases.find_one({"id": purchase_id}))


@router.delete("/purchases/{purchase_id}", status_code=204)
async def delete_purchase(purchase_id: str) -> None:
    await db.purchases.delete_one({"id": purchase_id})


@router.get("/dashboard", response_model=Dashboard)
async def dashboard() -> Dashboard:
    docs = await db.purchases.find().sort("purchase_date", -1).to_list(1000)
    purchases = [as_purchase(d) for d in docs]
    today = date.today()
    due: list[DueItem] = []
    active = expiring = expired = item_count = 0
    for purchase in purchases:
        for item in purchase.items:
            item_count += 1
            for warranty in item.warranties:
                days = (date.fromisoformat(warranty.end_date) - today).days
                if days >= 0:
                    active += 1
                if 0 <= days <= 30:
                    expiring += 1
                    due.append(DueItem(item_id=item.id, purchase_id=purchase.id, name=item.name, kind="warranty", due_date=warranty.end_date, days_left=days))
                elif days < 0:
                    expired += 1
            if item.return_deadline:
                days = (date.fromisoformat(item.return_deadline) - today).days
                if 0 <= days <= 30:
                    due.append(DueItem(item_id=item.id, purchase_id=purchase.id, name=item.name, kind="return", due_date=item.return_deadline, days_left=days))
    due.sort(key=lambda x: x.days_left)
    return Dashboard(expiring_soon=due[:8], recent=purchases[:5], counts=DashboardCounts(purchases=len(purchases), items=item_count, active=active, expiring=expiring, expired=expired))


@router.get("/notifications", response_model=list[Notification])
async def notifications() -> list[Notification]:
    docs = await db.notifications.find().sort("created_at", -1).to_list(50)
    return [Notification(**clean(d)) for d in docs]


@router.post("/notifications/{notification_id}/read", status_code=204)
async def read_notification(notification_id: str) -> None:
    await db.notifications.update_one({"id": notification_id}, {"$set": {"read": True}})


@router.get("/settings/notifications", response_model=NotificationSettings)
async def get_settings() -> NotificationSettings:
    doc = await db.settings.find_one({"id": "demo"})
    return NotificationSettings(**(doc or {}))


@router.put("/settings/notifications", response_model=NotificationSettings)
async def put_settings(payload: NotificationSettings) -> NotificationSettings:
    await db.settings.update_one({"id": "demo"}, {"$set": payload.model_dump()}, upsert=True)
    return payload
