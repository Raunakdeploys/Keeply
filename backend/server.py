import asyncio
from contextlib import asynccontextmanager, suppress
from datetime import date, datetime, timedelta, timezone
import logging
from pathlib import Path

from dotenv import load_dotenv
from fastapi import APIRouter, FastAPI
from starlette.middleware.cors import CORSMiddleware

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")
from lib.db import client, db, ensure_indexes
from models.keeply import Item, Money, Notification, Purchase, Warranty
from routers.keeply import router as keeply_router


async def seed_demo() -> None:
    if await db.purchases.count_documents({}) > 0:
        return
    purchase_date = (date.today() - timedelta(days=48)).isoformat()
    warranty_end = (date.today() + timedelta(days=18)).isoformat()
    item = Item(name="Samsung 55\" Frame TV", brand="Samsung", model="QA55LS03", category="Home electronics", price=Money(amount_minor=12499000), coverage_status="expiring", warranties=[Warranty(start_date=purchase_date, duration_months=12, end_date=warranty_end, end_date_source="invoice")])
    purchase = Purchase(seller="Croma · Indiranagar", invoice_number="CR-240918-4821", purchase_date=purchase_date, total=Money(amount_minor=12499000), items=[item], notes="Living room setup")
    await db.purchases.insert_one(purchase.model_dump())
    note = Notification(title="Warranty ending soon", body=f"{item.name} is covered for 18 more days.", link="/app")
    await db.notifications.insert_one(note.model_dump())
    await db.settings.update_one({"id": "demo"}, {"$setOnInsert": {"id": "demo", "email_enabled": True, "in_app_enabled": True, "warranty_days": [30, 7], "return_days": [2]}}, upsert=True)


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.index_task = asyncio.create_task(ensure_indexes())
    await seed_demo()
    yield
    app.state.index_task.cancel()
    with suppress(asyncio.CancelledError):
        await app.state.index_task
    client.close()


app = FastAPI(title="Keeply API", lifespan=lifespan)
api_router = APIRouter(prefix="/api")
api_router.include_router(keeply_router, prefix="/v1")
app.include_router(api_router)
app.add_middleware(CORSMiddleware, allow_credentials=True, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])
logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
