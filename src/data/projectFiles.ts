import mainPy from '../../backend/main.py?raw';
import modelsPy from '../../backend/models.py?raw';
import schemasPy from '../../backend/schemas.py?raw';
import databasePy from '../../backend/database.py?raw';
import wsManagerPy from '../../backend/ws_manager.py?raw';
import seedPy from '../../backend/seed.py?raw';
import initPy from '../../backend/__init__.py?raw';
import requirementsTxt from '../../backend/requirements.txt?raw';
import gitignoreContent from '../../.gitignore?raw';
import readmeMd from '../../README.md?raw';

export interface ProjectFile {
  path: string;
  label: string;
  group: 'backend' | 'root';
  language: 'python' | 'text' | 'markdown';
  summary: string;
  content: string;
  lineCount: number;
}

function makeFile(
  file: Omit<ProjectFile, 'lineCount'>,
): ProjectFile {
  const normalized = file.content.replace(/\r\n/g, '\n');
  const lineCount = normalized.endsWith('\n')
    ? normalized.split('\n').length - 1
    : normalized.split('\n').length;
  return { ...file, content: normalized, lineCount };
}

export const STEP_1_FILES: ProjectFile[] = [
  makeFile({
    path: 'backend/main.py',
    label: 'main.py',
    group: 'backend',
    language: 'python',
    summary:
      'FastAPI server with menu CRUD, order placement, pickup token generator, and WebSocket routes.',
    content: mainPy,
  }),
  makeFile({
    path: 'backend/models.py',
    label: 'models.py',
    group: 'backend',
    language: 'python',
    summary:
      'SQLAlchemy 2.0 ORM models for MenuItem, Order, OrderItem, and status enums.',
    content: modelsPy,
  }),
  makeFile({
    path: 'backend/schemas.py',
    label: 'schemas.py',
    group: 'backend',
    language: 'python',
    summary:
      'Pydantic v2 request and response validation schemas plus WebSocket event shape.',
    content: schemasPy,
  }),
  makeFile({
    path: 'backend/database.py',
    label: 'database.py',
    group: 'backend',
    language: 'python',
    summary:
      'SQLite engine setup with WAL journal mode, foreign key enforcement, and session dependency.',
    content: databasePy,
  }),
  makeFile({
    path: 'backend/ws_manager.py',
    label: 'ws_manager.py',
    group: 'backend',
    language: 'python',
    summary:
      'Connection hub pushing real-time order updates to student trackers and staff dashboards.',
    content: wsManagerPy,
  }),
  makeFile({
    path: 'backend/seed.py',
    label: 'seed.py',
    group: 'backend',
    language: 'python',
    summary:
      'Idempotent seed script with 12 realistic college canteen items, prep times, and add-ons.',
    content: seedPy,
  }),
  makeFile({
    path: 'backend/requirements.txt',
    label: 'requirements.txt',
    group: 'backend',
    language: 'text',
    summary:
      'Pinned dependencies for FastAPI, Uvicorn, SQLAlchemy, Pydantic, and WebSockets.',
    content: requirementsTxt,
  }),
  makeFile({
    path: 'backend/__init__.py',
    label: '__init__.py',
    group: 'backend',
    language: 'python',
    summary: 'Marks backend/ as a Python package for clean module imports.',
    content: initPy,
  }),
  makeFile({
    path: '.gitignore',
    label: '.gitignore',
    group: 'root',
    language: 'text',
    summary:
      'Ignores Python venvs, bytecode, SQLite files, Flutter build output, and Android Studio metadata.',
    content: gitignoreContent,
  }),
  makeFile({
    path: 'README.md',
    label: 'README.md',
    group: 'root',
    language: 'markdown',
    summary:
      'GitHub-ready documentation covering features, architecture, setup commands, and endpoints.',
    content: readmeMd,
  }),
];

export interface TreeEntry {
  path: string;
  name: string;
  depth: number;
  kind: 'folder' | 'file';
  step: 1 | 2;
  note: string;
}

export const FULL_FOLDER_TREE: TreeEntry[] = [
  { path: 'cafe-express', name: 'cafe-express/', depth: 0, kind: 'folder', step: 1, note: 'Repository root' },
  { path: 'backend', name: 'backend/', depth: 1, kind: 'folder', step: 1, note: 'Python FastAPI API' },
  { path: 'backend/__init__.py', name: '__init__.py', depth: 2, kind: 'file', step: 1, note: 'Package marker' },
  { path: 'backend/main.py', name: 'main.py', depth: 2, kind: 'file', step: 1, note: 'REST & WebSocket routes' },
  { path: 'backend/models.py', name: 'models.py', depth: 2, kind: 'file', step: 1, note: 'SQLAlchemy ORM models' },
  { path: 'backend/schemas.py', name: 'schemas.py', depth: 2, kind: 'file', step: 1, note: 'Pydantic v2 validation' },
  { path: 'backend/database.py', name: 'database.py', depth: 2, kind: 'file', step: 1, note: 'SQLite WAL engine' },
  { path: 'backend/ws_manager.py', name: 'ws_manager.py', depth: 2, kind: 'file', step: 1, note: 'Live socket broadcast hub' },
  { path: 'backend/seed.py', name: 'seed.py', depth: 2, kind: 'file', step: 1, note: '12 canteen menu items' },
  { path: 'backend/requirements.txt', name: 'requirements.txt', depth: 2, kind: 'file', step: 1, note: 'Pinned Python packages' },
  { path: 'mobile_app', name: 'mobile_app/', depth: 1, kind: 'folder', step: 2, note: 'Flutter (Android Studio)' },
  { path: 'mobile_app/pubspec.yaml', name: 'pubspec.yaml', depth: 2, kind: 'file', step: 2, note: 'http, provider, web_socket_channel' },
  { path: 'mobile_app/lib', name: 'lib/', depth: 2, kind: 'folder', step: 2, note: 'Dart application source' },
  { path: 'mobile_app/lib/main.dart', name: 'main.dart', depth: 3, kind: 'file', step: 2, note: 'MultiProvider & Material 3 theme' },
  { path: 'mobile_app/lib/config/api_config.dart', name: 'config/api_config.dart', depth: 3, kind: 'file', step: 2, note: 'Emulator 10.0.2.2 base URLs' },
  { path: 'mobile_app/lib/models', name: 'models/', depth: 3, kind: 'folder', step: 2, note: 'menu_item.dart, order.dart' },
  { path: 'mobile_app/lib/services', name: 'services/', depth: 3, kind: 'folder', step: 2, note: 'api_service.dart, ws_service.dart' },
  { path: 'mobile_app/lib/providers', name: 'providers/', depth: 3, kind: 'folder', step: 2, note: 'Menu, Cart, Order state' },
  { path: 'mobile_app/lib/screens/home_screen.dart', name: 'screens/home_screen.dart', depth: 3, kind: 'file', step: 2, note: 'Search, categories, menu cards' },
  { path: 'mobile_app/lib/screens/cart_screen.dart', name: 'screens/cart_screen.dart', depth: 3, kind: 'file', step: 2, note: 'Add-ons, notes, subtotal' },
  { path: 'mobile_app/lib/screens/order_tracking_screen.dart', name: 'screens/order_tracking_screen.dart', depth: 3, kind: 'file', step: 2, note: 'Token & live WS stepper' },
  { path: 'mobile_app/lib/screens/order_history_screen.dart', name: 'screens/order_history_screen.dart', depth: 3, kind: 'file', step: 2, note: 'Past orders & Reorder' },
  { path: 'mobile_app/lib/screens/staff_dashboard_screen.dart', name: 'screens/staff_dashboard_screen.dart', depth: 3, kind: 'file', step: 2, note: 'One-tap kitchen status toggle' },
  { path: 'mobile_app/lib/widgets', name: 'widgets/', depth: 3, kind: 'folder', step: 2, note: 'menu_item_card.dart, status_stepper.dart' },
  { path: '.gitignore', name: '.gitignore', depth: 1, kind: 'file', step: 1, note: 'Python, SQLite, Flutter ignores' },
  { path: 'README.md', name: 'README.md', depth: 1, kind: 'file', step: 1, note: 'GitHub project guide' },
];

export interface ApiEndpointDoc {
  method: 'GET' | 'POST' | 'PATCH' | 'WS';
  path: string;
  scope: string;
  description: string;
  queryOrBody: string;
}

export const API_ENDPOINTS: ApiEndpointDoc[] = [
  {
    method: 'GET',
    path: '/health',
    scope: 'System',
    description: 'Confirms server availability for mobile clients and emulator checks.',
    queryOrBody: 'Returns {"status": "ok", "service": "CAFE FastAPI Backend"}',
  },
  {
    method: 'GET',
    path: '/menu',
    scope: 'Student',
    description: 'Lists menu items ordered by category and name.',
    queryOrBody: '?category=Breakfast&available_only=true&search=dosa',
  },
  {
    method: 'POST',
    path: '/menu',
    scope: 'Staff',
    description: 'Adds a new food or beverage item to SQLite.',
    queryOrBody: '{ name, category, price, prep_time_minutes, addon_options[] }',
  },
  {
    method: 'PATCH',
    path: '/menu/{id}',
    scope: 'Staff',
    description: 'Updates stock availability, price, or prep time on an existing item.',
    queryOrBody: '{ is_available?: bool, price?: number, prep_time_minutes?: int }',
  },
  {
    method: 'POST',
    path: '/orders',
    scope: 'Student',
    description: 'Validates stock, computes totals server-side, and generates a #A12 pickup token.',
    queryOrBody: '{ student_name, notes, items: [{ menu_item_id, quantity, addons, special_instructions }] }',
  },
  {
    method: 'GET',
    path: '/orders',
    scope: 'Staff / History',
    description: 'Lists orders newest-first with line items attached.',
    queryOrBody: '?status=Preparing (optional filter)',
  },
  {
    method: 'GET',
    path: '/orders/{id}',
    scope: 'Student',
    description: 'Fetches full order status, token, ready time, and line items.',
    queryOrBody: 'Path parameter: integer order ID',
  },
  {
    method: 'PATCH',
    path: '/orders/{id}/status',
    scope: 'Staff',
    description: 'Advances status strictly forward and pushes a live WebSocket event.',
    queryOrBody: '{ status: "Placed" | "Preparing" | "Ready for Pickup" | "Collected" }',
  },
  {
    method: 'WS',
    path: '/ws/orders/{id}',
    scope: 'Student',
    description: 'Sends snapshot immediately on connect, then pushes each status transition.',
    queryOrBody: 'Accepts "ping" -> replies "pong"',
  },
  {
    method: 'WS',
    path: '/ws/staff/orders',
    scope: 'Staff',
    description: 'Broadcasts order_created and status_updated events to kitchen dashboards.',
    queryOrBody: 'JSON event stream across all active orders',
  },
];

export const SETUP_COMMANDS = {
  macLinuxBackend: `cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python seed.py
uvicorn main:app --reload --host 0.0.0.0 --port 8000`,
  windowsBackend: `cd backend
python -m venv .venv
.venv\\Scripts\\Activate.ps1
pip install -r requirements.txt
python seed.py
uvicorn main:app --reload --host 0.0.0.0 --port 8000`,
  verifyApi: `curl http://localhost:8000/health
curl "http://localhost:8000/menu?category=Breakfast"`,
  emulatorBridge: `// Android Studio Emulator (maps to host machine localhost:8000)
const String apiBaseUrl = 'http://10.0.2.2:8000';
const String wsBaseUrl  = 'ws://10.0.2.2:8000';

// Physical Android Phone on the same Wi-Fi (replace with your PC LAN IP)
// const String apiBaseUrl = 'http://192.168.1.42:8000';`,
  flutterLaunch: `cd mobile_app
flutter pub get
flutter run`,
};
