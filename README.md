# CAFE: Canteen Automated Food Express

An automated digital food ordering platform built to cut peak-hour college canteen queues and streamline counter pickup. Students browse live menu availability, customize orders, receive a short pickup token (for example, `#A12`), and watch real-time preparation updates over WebSockets while staff advance orders in one tap.

## Features

- **Menu & Availability API**: Filter by category (`Breakfast`, `Snacks`, `Meals`, `Beverages`), search items, and toggle stock status in real time.
- **Authoritative Order Pricing**: Totals and estimated ready times (including an active-queue buffer) are computed server-side from SQLite menu rows.
- **Unique Pickup Tokens**: Every placed order receives a short counter token (`#A12`–`#Z99`).
- **Real-Time WebSocket Tracking**: Live status progression (`Placed` → `Preparing` → `Ready for Pickup` → `Collected`) pushed instantly to both `/ws/orders/{id}` and `/ws/staff/orders`.
- **Idempotent Seeding**: Comes preloaded with 12 realistic college canteen items (Masala Dosa, Idli Sambar, Veg Puff, Samosa, Cold Coffee, Fried Rice, South Indian Meals, and more).
- **Flutter Mobile Client (Step 2)**: Provider-based Android app ready to connect to FastAPI via the Android Studio emulator bridge (`10.0.2.2:8000`).

## Architecture

```text
Flutter Mobile App (Provider)
   │  REST (HTTP)          ▲  Live Status Push (WebSocket)
   ▼                       │
FastAPI Server (uvicorn :8000)
   ├── /menu               GET / POST / PATCH
   ├── /orders             POST / GET / PATCH .../status
   ├── /ws/orders/{id}     Student live order tracker
   └── /ws/staff/orders    Staff kitchen feed
   │
   ▼
SQLite Database (backend/cafe.db — WAL mode)
```

## Project Structure

```text
cafe-express/
├── backend/                     # Step 1 (Generated)
│   ├── __init__.py
│   ├── main.py                  # FastAPI routes & WebSocket endpoints
│   ├── models.py                # SQLAlchemy ORM models & enums
│   ├── schemas.py               # Pydantic v2 validation schemas
│   ├── database.py              # SQLite engine & session lifecycle
│   ├── ws_manager.py            # Real-time WebSocket connection hub
│   ├── seed.py                  # Idempotent college canteen seed script
│   └── requirements.txt         # Pinned Python dependencies
├── mobile_app/                  # Step 2 (Pending confirmation)
│   ├── pubspec.yaml
│   └── lib/
│       ├── main.dart
│       ├── config/
│       │   └── api_config.dart
│       ├── models/
│       │   ├── menu_item.dart
│       │   └── order.dart
│       ├── services/
│       │   ├── api_service.dart
│       │   └── ws_service.dart
│       ├── providers/
│       │   ├── menu_provider.dart
│       │   ├── cart_provider.dart
│       │   └── order_provider.dart
│       ├── screens/
│       │   ├── home_screen.dart
│       │   ├── cart_screen.dart
│       │   ├── order_tracking_screen.dart
│       │   ├── order_history_screen.dart
│       │   └── staff_dashboard_screen.dart
│       └── widgets/
│           ├── menu_item_card.dart
│           └── status_stepper.dart
├── .gitignore
└── README.md
```

## Local Setup

### 1. Run the FastAPI Backend

**macOS / Linux:**

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python seed.py
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

**Windows (PowerShell):**

```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python seed.py
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

Open interactive Swagger docs at `http://localhost:8000/docs`.

### 2. Connect the Android Studio Emulator

Inside the Android Emulator, `localhost` refers to the emulated phone itself. Point the Flutter app to your host machine's loopback bridge:

- **HTTP Base URL**: `http://10.0.2.2:8000`
- **WebSocket Base URL**: `ws://10.0.2.2:8000`
- **Physical Device (same Wi-Fi)**: `http://<YOUR_LAN_IP>:8000` (keep `--host 0.0.0.0`)

Quick connectivity check inside your terminal:

```bash
curl http://localhost:8000/health
curl http://localhost:8000/menu?category=Breakfast
```

### 3. Launch the Flutter App (after Step 2 is generated)

```bash
cd mobile_app
flutter pub get
flutter run
```

## API Reference

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/health` | Verify server reachability |
| `GET` | `/menu` | List menu items (`?category=`, `?available_only=`, `?search=`) |
| `POST` | `/menu` | Create a new menu item (staff) |
| `PATCH` | `/menu/{id}` | Update price, prep time, or availability (staff) |
| `POST` | `/orders` | Place order, generate `#A12` token, calculate ready time |
| `GET` | `/orders` | List all orders newest-first (`?status=`) |
| `GET` | `/orders/{id}` | Fetch order details and line items |
| `PATCH` | `/orders/{id}/status` | Advance status and push live WebSocket event |
| `WS` | `/ws/orders/{id}` | Real-time status stream for a single student order |
| `WS` | `/ws/staff/orders` | Real-time queue stream for the canteen staff dashboard |

## Status Progression

Orders move strictly forward:

`Placed` → `Preparing` → `Ready for Pickup` → `Collected`

Reverting an order to an earlier stage returns `400 Bad Request`.
