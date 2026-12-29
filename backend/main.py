"""CAFE: Canteen Automated Food Express — FastAPI Backend Server.

Run locally from inside backend/:
    uvicorn main:app --reload --host 0.0.0.0 --port 8000

Android Studio emulator connects using:
    HTTP: http://10.0.2.2:8000
    WS:   ws://10.0.2.2:8000/ws/orders/{order_id}
"""

from __future__ import annotations

import os
import random
import string
from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone

from fastapi import (
    Depends,
    FastAPI,
    HTTPException,
    Query,
    WebSocket,
    WebSocketDisconnect,
    status,
)
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

try:
    from .database import get_db, init_db
    from .models import STATUS_FLOW, MenuCategory, MenuItem, Order, OrderItem, OrderStatus
    from .schemas import (
        MenuItemCreate,
        MenuItemResponse,
        MenuItemUpdate,
        OrderCreate,
        OrderItemResponse,
        OrderResponse,
        OrderStatusEvent,
        OrderStatusUpdate,
    )
    from .seed import seed_menu
    from .ws_manager import ws_manager
except ImportError:
    from database import get_db, init_db
    from models import STATUS_FLOW, MenuCategory, MenuItem, Order, OrderItem, OrderStatus
    from schemas import (
        MenuItemCreate,
        MenuItemResponse,
        MenuItemUpdate,
        OrderCreate,
        OrderItemResponse,
        OrderResponse,
        OrderStatusEvent,
        OrderStatusUpdate,
    )
    from seed import seed_menu
    from ws_manager import ws_manager


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Initialize SQLite schema and auto-seed menu items on first run."""
    init_db()
    if os.getenv("CAFE_AUTO_SEED", "true").lower() == "true":
        seed_menu()
    yield


app = FastAPI(
    title="CAFE: Canteen Automated Food Express API",
    description="Real-time digital canteen ordering API with SQLite and WebSockets.",
    version="1.0.0",
    lifespan=lifespan,
)

# Restrict origins via CAFE_CORS_ORIGINS env var in production.
raw_origins = os.getenv("CAFE_CORS_ORIGINS", "*")
allowed_origins = [origin.strip() for origin in raw_origins.split(",") if origin.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# Internal helpers
# ---------------------------------------------------------------------------


def _serialize_order(order: Order) -> OrderResponse:
    """Convert an ORM Order (with loaded items) into an API response schema."""
    items_out = [
        OrderItemResponse(
            id=line.id,
            menu_item_id=line.menu_item_id,
            item_name=line.item_name,
            unit_price=round(line.unit_price, 2),
            quantity=line.quantity,
            line_total=round(line.unit_price * line.quantity, 2),
            addons=[part.strip() for part in line.addons.split(",") if part.strip()],
            special_instructions=line.special_instructions,
        )
        for line in order.items
    ]
    return OrderResponse(
        id=order.id,
        pickup_token=order.pickup_token,
        student_name=order.student_name,
        status=order.status,
        total_amount=round(order.total_amount, 2),
        estimated_prep_minutes=order.estimated_prep_minutes,
        estimated_ready_at=order.estimated_ready_at,
        notes=order.notes,
        created_at=order.created_at,
        updated_at=order.updated_at,
        items=items_out,
    )


def _build_ws_event(event_name: str, order: Order) -> dict:
    event = OrderStatusEvent(
        event=event_name,
        order_id=order.id,
        pickup_token=order.pickup_token,
        status=order.status,
        estimated_ready_at=order.estimated_ready_at.isoformat(),
        updated_at=order.updated_at.isoformat(),
        total_amount=round(order.total_amount, 2),
        student_name=order.student_name,
    )
    return event.model_dump(mode="json")


def _generate_pickup_token(db: Session) -> str:
    """Generate a unique short token such as #A12 for counter pickup."""
    count = db.scalar(select(func.count(Order.id))) or 0
    letter_index = ((count + 11) // 90) % len(string.ascii_uppercase)
    number = 10 + ((count + 12) % 90)
    candidate = f"#{string.ascii_uppercase[letter_index]}{number}"

    exists = db.scalar(select(Order.id).where(Order.pickup_token == candidate))
    if not exists:
        return candidate

    for _ in range(50):
        letter = random.choice(string.ascii_uppercase)
        digits = random.randint(10, 99)
        fallback = f"#{letter}{digits}"
        if not db.scalar(select(Order.id).where(Order.pickup_token == fallback)):
            return fallback

    raise HTTPException(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        detail="Could not allocate a unique pickup token.",
    )


def _get_order_or_404(db: Session, order_id: int) -> Order:
    stmt = (
        select(Order)
        .options(joinedload(Order.items))
        .where(Order.id == order_id)
    )
    order = db.execute(stmt).unique().scalar_one_or_none()
    if order is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Order #{order_id} not found.",
        )
    return order


# ---------------------------------------------------------------------------
# Health endpoint
# ---------------------------------------------------------------------------


@app.get("/health", tags=["System"])
def health_check() -> dict[str, str]:
    """Quick connectivity check used by mobile clients and emulators."""
    return {"status": "ok", "service": "CAFE FastAPI Backend"}


# ---------------------------------------------------------------------------
# Menu endpoints
# ---------------------------------------------------------------------------


@app.get("/menu", response_model=list[MenuItemResponse], tags=["Menu"])
def list_menu(
    category: MenuCategory | None = Query(default=None),
    available_only: bool = Query(default=False),
    search: str | None = Query(default=None, max_length=80),
    db: Session = Depends(get_db),
) -> list[MenuItem]:
    """Fetch menu items with optional category, availability, and search filters."""
    stmt = select(MenuItem).order_by(MenuItem.category, MenuItem.name)
    if category is not None:
        stmt = stmt.where(MenuItem.category == category)
    if available_only:
        stmt = stmt.where(MenuItem.is_available.is_(True))
    if search:
        pattern = f"%{search.strip()}%"
        stmt = stmt.where(
            MenuItem.name.ilike(pattern) | MenuItem.description.ilike(pattern)
        )
    return list(db.scalars(stmt).all())


@app.post(
    "/menu",
    response_model=MenuItemResponse,
    status_code=status.HTTP_201_CREATED,
    tags=["Menu (Staff)"],
)
def create_menu_item(
    payload: MenuItemCreate,
    db: Session = Depends(get_db),
) -> MenuItem:
    """Create a new menu item (canteen staff)."""
    existing = db.scalar(
        select(MenuItem.id).where(func.lower(MenuItem.name) == payload.name.lower())
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Menu item '{payload.name}' already exists.",
        )
    item = MenuItem(
        name=payload.name.strip(),
        description=payload.description.strip(),
        category=payload.category,
        price=round(payload.price, 2),
        prep_time_minutes=payload.prep_time_minutes,
        is_available=payload.is_available,
        is_veg=payload.is_veg,
        addon_options=", ".join(opt.strip() for opt in payload.addon_options if opt.strip()),
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@app.patch("/menu/{item_id}", response_model=MenuItemResponse, tags=["Menu (Staff)"])
def update_menu_item(
    item_id: int,
    payload: MenuItemUpdate,
    db: Session = Depends(get_db),
) -> MenuItem:
    """Update price, stock availability, prep time, or details for a menu item."""
    item = db.get(MenuItem, item_id)
    if item is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Menu item #{item_id} not found.",
        )

    updates = payload.model_dump(exclude_unset=True)
    if "addon_options" in updates and updates["addon_options"] is not None:
        updates["addon_options"] = ", ".join(
            opt.strip() for opt in updates["addon_options"] if opt.strip()
        )
    if "price" in updates and updates["price"] is not None:
        updates["price"] = round(updates["price"], 2)

    for field, value in updates.items():
        setattr(item, field, value)

    db.commit()
    db.refresh(item)
    return item


# ---------------------------------------------------------------------------
# Order endpoints
# ---------------------------------------------------------------------------


@app.post(
    "/orders",
    response_model=OrderResponse,
    status_code=status.HTTP_201_CREATED,
    tags=["Orders"],
)
async def create_order(
    payload: OrderCreate,
    db: Session = Depends(get_db),
) -> OrderResponse:
    """Create a new order, compute authoritative totals, and emit a pickup token."""
    requested_ids = {line.menu_item_id for line in payload.items}
    menu_rows = db.scalars(
        select(MenuItem).where(MenuItem.id.in_(requested_ids))
    ).all()
    menu_map = {row.id: row for row in menu_rows}

    total_amount = 0.0
    max_prep_minutes = 0
    order_lines: list[OrderItem] = []

    for line in payload.items:
        menu_item = menu_map.get(line.menu_item_id)
        if menu_item is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Menu item #{line.menu_item_id} not found.",
            )
        if not menu_item.is_available:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"'{menu_item.name}' is currently sold out.",
            )

        total_amount += menu_item.price * line.quantity
        max_prep_minutes = max(max_prep_minutes, menu_item.prep_time_minutes)
        order_lines.append(
            OrderItem(
                menu_item_id=menu_item.id,
                item_name=menu_item.name,
                unit_price=round(menu_item.price, 2),
                quantity=line.quantity,
                addons=", ".join(opt.strip() for opt in line.addons if opt.strip()),
                special_instructions=line.special_instructions.strip(),
            )
        )

    # Active queue buffer: +2 min for every 3 pending orders ahead in kitchen.
    active_count = db.scalar(
        select(func.count(Order.id)).where(
            Order.status.in_([OrderStatus.PLACED, OrderStatus.PREPARING])
        )
    ) or 0
    estimated_prep = max_prep_minutes + (active_count // 3) * 2
    now = datetime.now(timezone.utc)
    ready_at = now + timedelta(minutes=estimated_prep)

    order = Order(
        pickup_token=_generate_pickup_token(db),
        student_name=payload.student_name.strip(),
        status=OrderStatus.PLACED,
        total_amount=round(total_amount, 2),
        estimated_prep_minutes=estimated_prep,
        estimated_ready_at=ready_at,
        notes=payload.notes.strip(),
        items=order_lines,
    )
    db.add(order)
    db.commit()

    hydrated = _get_order_or_404(db, order.id)
    await ws_manager.broadcast_staff(_build_ws_event("order_created", hydrated))
    return _serialize_order(hydrated)


@app.get("/orders", response_model=list[OrderResponse], tags=["Orders (Staff)"])
def list_orders(
    status_filter: OrderStatus | None = Query(default=None, alias="status"),
    db: Session = Depends(get_db),
) -> list[OrderResponse]:
    """Return orders newest-first for the staff queue dashboard and order history."""
    stmt = (
        select(Order)
        .options(joinedload(Order.items))
        .order_by(Order.created_at.desc())
    )
    if status_filter is not None:
        stmt = stmt.where(Order.status == status_filter)

    orders = db.execute(stmt).unique().scalars().all()
    return [_serialize_order(order) for order in orders]


@app.get("/orders/{order_id}", response_model=OrderResponse, tags=["Orders"])
def get_order(order_id: int, db: Session = Depends(get_db)) -> OrderResponse:
    """Fetch full order details and line items by order ID."""
    return _serialize_order(_get_order_or_404(db, order_id))


@app.patch(
    "/orders/{order_id}/status",
    response_model=OrderResponse,
    tags=["Orders (Staff)"],
)
async def update_order_status(
    order_id: int,
    payload: OrderStatusUpdate,
    db: Session = Depends(get_db),
) -> OrderResponse:
    """Advance an order's status and broadcast the update over WebSockets."""
    order = _get_order_or_404(db, order_id)
    current_idx = STATUS_FLOW.index(order.status)
    target_idx = STATUS_FLOW.index(payload.status)

    if target_idx < current_idx:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot revert order from '{order.status.value}' to '{payload.status.value}'.",
        )

    order.status = payload.status
    order.updated_at = datetime.now(timezone.utc)
    db.commit()

    hydrated = _get_order_or_404(db, order.id)
    await ws_manager.broadcast_order(
        hydrated.id,
        _build_ws_event("status_updated", hydrated),
    )
    return _serialize_order(hydrated)


# ---------------------------------------------------------------------------
# WebSocket endpoints
# ---------------------------------------------------------------------------


@app.websocket("/ws/orders/{order_id}")
async def order_status_socket(
    websocket: WebSocket,
    order_id: int,
    db: Session = Depends(get_db),
) -> None:
    """Stream real-time status changes for a single student order."""
    order = db.get(Order, order_id)
    if order is None:
        await websocket.close(code=1008, reason="Order not found")
        return

    await ws_manager.connect_order(order_id, websocket)
    try:
        # Send current snapshot immediately on connect.
        await websocket.send_json(_build_ws_event("snapshot", order))
        while True:
            # Keep socket alive and answer optional client ping frames.
            message = await websocket.receive_text()
            if message.strip().lower() == "ping":
                await websocket.send_text("pong")
    except WebSocketDisconnect:
        ws_manager.disconnect_order(order_id, websocket)


@app.websocket("/ws/staff/orders")
async def staff_orders_socket(websocket: WebSocket) -> None:
    """Stream new orders and status changes to the canteen staff dashboard."""
    await ws_manager.connect_staff(websocket)
    try:
        while True:
            message = await websocket.receive_text()
            if message.strip().lower() == "ping":
                await websocket.send_text("pong")
    except WebSocketDisconnect:
        ws_manager.disconnect_staff(websocket)
