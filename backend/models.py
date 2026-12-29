"""SQLAlchemy ORM models for menu items, orders, and order line items."""

from __future__ import annotations

import enum
from datetime import datetime, timezone

from sqlalchemy import (
    Boolean,
    DateTime,
    Enum,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

try:
    from .database import Base
except ImportError:
    from database import Base


def utc_now() -> datetime:
    """Return a timezone-aware UTC timestamp."""
    return datetime.now(timezone.utc)


class MenuCategory(str, enum.Enum):
    """Menu categories browsable in the student mobile app."""

    BREAKFAST = "Breakfast"
    SNACKS = "Snacks"
    MEALS = "Meals"
    BEVERAGES = "Beverages"


class OrderStatus(str, enum.Enum):
    """Order lifecycle broadcast over WebSockets to students and staff."""

    PLACED = "Placed"
    PREPARING = "Preparing"
    READY = "Ready for Pickup"
    COLLECTED = "Collected"


STATUS_FLOW: list[OrderStatus] = [
    OrderStatus.PLACED,
    OrderStatus.PREPARING,
    OrderStatus.READY,
    OrderStatus.COLLECTED,
]


class MenuItem(Base):
    """A single food or beverage item offered by the college canteen."""

    __tablename__ = "menu_items"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(120), unique=True, nullable=False, index=True)
    description: Mapped[str] = mapped_column(Text, default="", nullable=False)
    category: Mapped[MenuCategory] = mapped_column(
        Enum(MenuCategory, values_callable=lambda e: [m.value for m in e]),
        nullable=False,
        index=True,
    )
    price: Mapped[float] = mapped_column(Float, nullable=False)
    prep_time_minutes: Mapped[int] = mapped_column(Integer, nullable=False, default=5)
    is_available: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_veg: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    addon_options: Mapped[str] = mapped_column(
        Text,
        default="",
        nullable=False,
        comment="Comma-separated quick customization options",
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utc_now, onupdate=utc_now
    )

    order_items: Mapped[list[OrderItem]] = relationship("OrderItem", back_populates="menu_item")


class Order(Base):
    """A student food order tracked via pickup token and live WebSocket updates."""

    __tablename__ = "orders"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    pickup_token: Mapped[str] = mapped_column(String(8), unique=True, nullable=False, index=True)
    student_name: Mapped[str] = mapped_column(String(100), nullable=False, default="Student")
    status: Mapped[OrderStatus] = mapped_column(
        Enum(OrderStatus, values_callable=lambda e: [m.value for m in e]),
        default=OrderStatus.PLACED,
        nullable=False,
        index=True,
    )
    total_amount: Mapped[float] = mapped_column(Float, nullable=False)
    estimated_prep_minutes: Mapped[int] = mapped_column(Integer, nullable=False, default=5)
    estimated_ready_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    notes: Mapped[str] = mapped_column(Text, default="", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utc_now, onupdate=utc_now
    )

    items: Mapped[list[OrderItem]] = relationship(
        "OrderItem",
        back_populates="order",
        cascade="all, delete-orphan",
        order_by="OrderItem.id",
    )


class OrderItem(Base):
    """Line item belonging to an order, snapshotting item name and unit price."""

    __tablename__ = "order_items"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    order_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("orders.id", ondelete="CASCADE"), nullable=False, index=True
    )
    menu_item_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("menu_items.id", ondelete="RESTRICT"), nullable=False
    )
    item_name: Mapped[str] = mapped_column(String(120), nullable=False)
    unit_price: Mapped[float] = mapped_column(Float, nullable=False)
    quantity: Mapped[int] = mapped_column(Integer, nullable=False)
    addons: Mapped[str] = mapped_column(Text, default="", nullable=False)
    special_instructions: Mapped[str] = mapped_column(Text, default="", nullable=False)

    order: Mapped[Order] = relationship("Order", back_populates="items")
    menu_item: Mapped[MenuItem] = relationship("MenuItem", back_populates="order_items")
