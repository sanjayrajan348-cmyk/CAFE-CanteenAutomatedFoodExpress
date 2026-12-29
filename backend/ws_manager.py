"""In-memory WebSocket connection manager for live CAFE order tracking."""

from __future__ import annotations

import logging
from collections import defaultdict
from typing import Any

from fastapi import WebSocket

logger = logging.getLogger("cafe.ws")


class OrderConnectionManager:
    """Manages active WebSocket clients per order ID and for the staff feed."""

    def __init__(self) -> None:
        self._order_channels: dict[int, set[WebSocket]] = defaultdict(set)
        self._staff_clients: set[WebSocket] = set()

    async def connect_order(self, order_id: int, websocket: WebSocket) -> None:
        await websocket.accept()
        self._order_channels[order_id].add(websocket)
        logger.debug("Client joined order channel %s", order_id)

    def disconnect_order(self, order_id: int, websocket: WebSocket) -> None:
        clients = self._order_channels.get(order_id)
        if not clients:
            return
        clients.discard(websocket)
        if not clients:
            self._order_channels.pop(order_id, None)

    async def connect_staff(self, websocket: WebSocket) -> None:
        await websocket.accept()
        self._staff_clients.add(websocket)

    def disconnect_staff(self, websocket: WebSocket) -> None:
        self._staff_clients.discard(websocket)

    async def broadcast_order(self, order_id: int, payload: dict[str, Any]) -> None:
        """Push an update to all students tracking order_id and all staff views."""
        stale_order_sockets: list[WebSocket] = []
        for ws in list(self._order_channels.get(order_id, set())):
            try:
                await ws.send_json(payload)
            except Exception:
                stale_order_sockets.append(ws)
        for ws in stale_order_sockets:
            self.disconnect_order(order_id, ws)

        await self.broadcast_staff(payload)

    async def broadcast_staff(self, payload: dict[str, Any]) -> None:
        """Push an event to every connected canteen staff dashboard."""
        stale_staff_sockets: list[WebSocket] = []
        for ws in list(self._staff_clients):
            try:
                await ws.send_json(payload)
            except Exception:
                stale_staff_sockets.append(ws)
        for ws in stale_staff_sockets:
            self.disconnect_staff(ws)


ws_manager = OrderConnectionManager()
