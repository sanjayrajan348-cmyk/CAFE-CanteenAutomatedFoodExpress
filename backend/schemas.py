"""Pydantic v2 request and response schemas for CAFE API endpoints."""

from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator

try:
    from .models import MenuCategory, OrderStatus
except ImportError:
    from models import MenuCategory, OrderStatus


# ---------------------------------------------------------------------------
# Menu schemas
# ---------------------------------------------------------------------------


class MenuItemBase(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    description: str = Field(default="", max_length=400)
    category: MenuCategory
    price: float = Field(..., gt=0, le=5000)
    prep_time_minutes: int = Field(..., ge=1, le=90)
    is_available: bool = True
    is_veg: bool = True
    addon_options: list[str] = Field(default_factory=list)


class MenuItemCreate(MenuItemBase):
    """Payload used by staff to add a new menu item (POST /menu)."""


class MenuItemUpdate(BaseModel):
    """Partial payload used by staff to edit price, stock, or prep time (PATCH /menu/{id})."""

    name: str | None = Field(default=None, min_length=2, max_length=120)
    description: str | None = Field(default=None, max_length=400)
    category: MenuCategory | None = None
    price: float | None = Field(default=None, gt=0, le=5000)
    prep_time_minutes: int | None = Field(default=None, ge=1, le=90)
    is_available: bool | None = None
    is_veg: bool | None = None
    addon_options: list[str] | None = None


class MenuItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    description: str
    category: MenuCategory
    price: float
    prep_time_minutes: int
    is_available: bool
    is_veg: bool
    addon_options: list[str]
    created_at: datetime
    updated_at: datetime

    @field_validator("addon_options", mode="before")
    @classmethod
    def _split_addons(cls, value: str | list[str]) -> list[str]:
        if isinstance(value, list):
            return value
        if not value:
            return []
        return [part.strip() for part in value.split(",") if part.strip()]


# ---------------------------------------------------------------------------
# Order schemas
# ---------------------------------------------------------------------------


class OrderItemCreate(BaseModel):
    menu_item_id: int = Field(..., gt=0)
    quantity: int = Field(..., ge=1, le=20)
    addons: list[str] = Field(default_factory=list, max_length=10)
    special_instructions: str = Field(default="", max_length=200)


class OrderCreate(BaseModel):
    student_name: str = Field(default="Student", min_length=1, max_length=100)
    notes: str = Field(default="", max_length=300)
    items: list[OrderItemCreate] = Field(..., min_length=1, max_length=30)


class OrderStatusUpdate(BaseModel):
    status: OrderStatus


class OrderItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    menu_item_id: int
    item_name: str
    unit_price: float
    quantity: int
    line_total: float
    addons: list[str]
    special_instructions: str


class OrderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    pickup_token: str
    student_name: str
    status: OrderStatus
    total_amount: float
    estimated_prep_minutes: int
    estimated_ready_at: datetime
    notes: str
    created_at: datetime
    updated_at: datetime
    items: list[OrderItemResponse]


class OrderStatusEvent(BaseModel):
    """JSON payload pushed over WebSockets (/ws/orders/{id} and /ws/staff/orders)."""

    event: str
    order_id: int
    pickup_token: str
    status: OrderStatus
    estimated_ready_at: str
    updated_at: str
    total_amount: float
    student_name: str
