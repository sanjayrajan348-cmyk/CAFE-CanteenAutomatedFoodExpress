import { useMemo, useState } from 'react';
import {
  Check,
  Minus,
  Plus,
  RotateCcw,
  Search,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import {
  INITIAL_MENU,
  MENU_CATEGORIES,
  ORDER_STATUS_FLOW,
  buildCartLineKey,
  buildWebSocketPayload,
  calculateCartSubtotal,
  calculateEstimatedPrepMinutes,
  createOrderRecord,
  filterMenu,
  formatClockTime,
  formatINR,
  getNextStatus,
  type CartLine,
  type MenuCategory,
  type MenuItem,
  type OrderRecord,
  type OrderStatus,
  type WebSocketOrderEvent,
} from '../lib/cafeEngine';

type SandboxPane = 'cart' | 'tracker' | 'history';

interface WsLogEntry {
  id: number;
  channel: string;
  payload: WebSocketOrderEvent;
}

const INITIAL_SEED_ORDER: OrderRecord = {
  id: 1,
  pickupToken: '#A12',
  studentName: 'Ananya K.',
  status: 'Preparing',
  totalAmount: 95,
  estimatedPrepMinutes: 8,
  estimatedReadyAt: new Date(Date.now() + 8 * 60_000).toISOString(),
  notes: '',
  createdAt: new Date(Date.now() - 2 * 60_000).toISOString(),
  updatedAt: new Date(Date.now() - 60_000).toISOString(),
  items: [
    {
      id: 1,
      menuItemId: 1,
      itemName: 'Masala Dosa',
      unitPrice: 50,
      quantity: 1,
      lineTotal: 50,
      addons: ['Extra Chutney'],
      specialInstructions: 'Crisp roast',
    },
    {
      id: 2,
      menuItemId: 10,
      itemName: 'Cold Coffee',
      unitPrice: 45,
      quantity: 1,
      lineTotal: 45,
      addons: ['Less Sugar'],
      specialInstructions: '',
    },
  ],
};

function statusLabelClass(status: OrderStatus): string {
  if (status === 'Collected') return 'text-slate-600';
  if (status === 'Ready for Pickup') return 'text-emerald-700';
  if (status === 'Preparing') return 'text-amber-700';
  return 'text-slate-800';
}

export function ApiSandboxView() {
  const [menu, setMenu] = useState<MenuItem[]>(INITIAL_MENU);
  const [category, setCategory] = useState<MenuCategory | 'All'>('All');
  const [search, setSearch] = useState('');
  const [availableOnly, setAvailableOnly] = useState(false);

  const [cart, setCart] = useState<CartLine[]>([]);
  const [studentName, setStudentName] = useState('Rohan S.');
  const [orderNotes, setOrderNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const [orders, setOrders] = useState<OrderRecord[]>([INITIAL_SEED_ORDER]);
  const [trackedOrderId, setTrackedOrderId] = useState<number>(INITIAL_SEED_ORDER.id);
  const [activePane, setActivePane] = useState<SandboxPane>('cart');

  const [wsLog, setWsLog] = useState<WsLogEntry[]>([
    {
      id: 1,
      channel: `/ws/orders/${INITIAL_SEED_ORDER.id}`,
      payload: buildWebSocketPayload('snapshot', INITIAL_SEED_ORDER),
    },
  ]);

  const [customizing, setCustomizing] = useState<MenuItem | null>(null);
  const [customQty, setCustomQty] = useState(1);
  const [customAddons, setCustomAddons] = useState<string[]>([]);
  const [customNote, setCustomNote] = useState('');

  const filteredMenu = useMemo(
    () => filterMenu(menu, { category, search, availableOnly }),
    [menu, category, search, availableOnly],
  );

  const activeQueueCount = useMemo(
    () =>
      orders.filter(
        (order) => order.status === 'Placed' || order.status === 'Preparing',
      ).length,
    [orders],
  );

  const cartCount = useMemo(
    () => cart.reduce((sum, line) => sum + line.quantity, 0),
    [cart],
  );

  const cartSubtotal = useMemo(() => calculateCartSubtotal(cart), [cart]);
  const cartPrepMinutes = useMemo(
    () => calculateEstimatedPrepMinutes(cart, activeQueueCount),
    [cart, activeQueueCount],
  );

  const trackedOrder =
    orders.find((order) => order.id === trackedOrderId) ?? orders[0] ?? null;

  function openCustomizer(item: MenuItem) {
    setCustomizing(item);
    setCustomQty(1);
    setCustomAddons([]);
    setCustomNote('');
  }

  function toggleCustomAddon(addon: string) {
    setCustomAddons((prev) =>
      prev.includes(addon) ? prev.filter((a) => a !== addon) : [...prev, addon],
    );
  }

  function confirmAddToCart() {
    if (!customizing) return;
    const key = buildCartLineKey(customizing.id, customAddons, customNote);
    setCart((prev) => {
      const existing = prev.find((line) => line.key === key);
      if (existing) {
        return prev.map((line) =>
          line.key === key
            ? { ...line, quantity: Math.min(20, line.quantity + customQty) }
            : line,
        );
      }
      return [
        ...prev,
        {
          key,
          menuItemId: customizing.id,
          name: customizing.name,
          unitPrice: customizing.price,
          prepTimeMinutes: customizing.prepTimeMinutes,
          quantity: customQty,
          addons: [...customAddons],
          specialInstructions: customNote.trim(),
        },
      ];
    });
    setFormError(null);
    setCustomizing(null);
    setActivePane('cart');
  }

  function updateCartQty(key: string, delta: number) {
    setCart((prev) =>
      prev
        .map((line) =>
          line.key === key ? { ...line, quantity: line.quantity + delta } : line,
        )
        .filter((line) => line.quantity > 0),
    );
  }

  function toggleMenuAvailability(itemId: number) {
    setMenu((prev) =>
      prev.map((item) =>
        item.id === itemId ? { ...item, isAvailable: !item.isAvailable } : item,
      ),
    );
  }

  function pushWsEvent(channel: string, payload: WebSocketOrderEvent) {
    setWsLog((prev) => [{ id: Date.now() + Math.random(), channel, payload }, ...prev].slice(0, 10));
  }

  function handlePlaceOrder() {
    const cleanName = studentName.trim();
    if (!cleanName) {
      setFormError('Enter a student name before placing the order.');
      return;
    }
    if (cart.length === 0) {
      setFormError('Add at least one menu item to place an order.');
      return;
    }

    try {
      const nextId = orders.reduce((max, order) => Math.max(max, order.id), 0) + 1;
      const created = createOrderRecord({
        id: nextId,
        studentName: cleanName,
        notes: orderNotes,
        cart,
        menu,
        existingOrders: orders,
      });

      setOrders((prev) => [created, ...prev]);
      setTrackedOrderId(created.id);
      setCart([]);
      setOrderNotes('');
      setFormError(null);
      setActivePane('tracker');
      pushWsEvent(
        `/ws/staff/orders`,
        buildWebSocketPayload('order_created', created),
      );
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : 'Unable to place order.',
      );
    }
  }

  function advanceOrderStatus(orderId: number) {
    setOrders((prev) =>
      prev.map((order) => {
        if (order.id !== orderId) return order;
        const nextStatus = getNextStatus(order.status);
        if (!nextStatus) return order;
        const updated: OrderRecord = {
          ...order,
          status: nextStatus,
          updatedAt: new Date().toISOString(),
        };
        pushWsEvent(
          `/ws/orders/${updated.id}`,
          buildWebSocketPayload('status_updated', updated),
        );
        return updated;
      }),
    );
  }

  function handleReorder(order: OrderRecord) {
    const unavailableNames: string[] = [];
    const nextLines: CartLine[] = [];

    for (const line of order.items) {
      const current = menu.find((item) => item.id === line.menuItemId);
      if (!current || !current.isAvailable) {
        unavailableNames.push(line.itemName);
        continue;
      }
      nextLines.push({
        key: buildCartLineKey(current.id, line.addons, line.specialInstructions),
        menuItemId: current.id,
        name: current.name,
        unitPrice: current.price,
        prepTimeMinutes: current.prepTimeMinutes,
        quantity: line.quantity,
        addons: [...line.addons],
        specialInstructions: line.specialInstructions,
      });
    }

    if (nextLines.length > 0) {
      setCart(nextLines);
      setActivePane('cart');
      setFormError(
        unavailableNames.length > 0
          ? `Skipped sold-out item(s): ${unavailableNames.join(', ')}.`
          : null,
      );
    } else {
      setFormError('All items from that order are currently sold out.');
      setActivePane('cart');
    }
  }

  return (
    <div className="space-y-6">
      {/* Header row */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Interactive API Sandbox
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Simulates the exact FastAPI contract in-browser using the 12 seeded menu
            items, server-authoritative pricing, and live WebSocket order events.
          </p>
        </div>
        <p className="text-xs text-slate-500 tabular-nums">
          Active kitchen queue: {activeQueueCount} order(s)
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Left: Menu Browser (GET /menu + PATCH /menu/{id}) */}
        <section className="lg:col-span-7 min-w-0 space-y-4">
          <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <label htmlFor="menu-search" className="sr-only">
                  Search canteen menu
                </label>
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="menu-search"
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search Masala Dosa, coffee, samosa..."
                  className="w-full rounded-md border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 cursor-pointer">
                <input
                  type="checkbox"
                  checked={availableOnly}
                  onChange={(e) => setAvailableOnly(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 accent-emerald-700"
                />
                In stock only
              </label>
            </div>

            <div
              role="tablist"
              aria-label="Menu categories"
              className="flex flex-nowrap items-center gap-1 overflow-x-auto rounded-lg bg-slate-100 p-1"
            >
              {(['All', ...MENU_CATEGORIES] as const).map((cat) => {
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setCategory(cat)}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Menu list */}
          {filteredMenu.length === 0 ? (
            <div className="rounded-lg border border-slate-200 bg-white px-6 py-12 text-center">
              <p className="text-sm font-semibold text-slate-900">
                No menu items match this filter
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Adjust your search or turn off the stock filter to see all 12 items.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCategory('All');
                  setSearch('');
                  setAvailableOnly(false);
                }}
                className="mt-4 rounded-md border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {filteredMenu.map((item) => (
                <article
                  key={item.id}
                  className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="text-sm font-semibold text-slate-900">
                        {item.name}
                      </h2>
                      <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums shrink-0">
                        {formatINR(item.price)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {item.category}
                      <span aria-hidden="true"> · </span>
                      <span className="tabular-nums">{item.prepTimeMinutes} min</span>
                      <span aria-hidden="true"> · </span>
                      <span
                        className={
                          item.isAvailable
                            ? 'font-medium text-emerald-700'
                            : 'font-medium text-red-700'
                        }
                      >
                        {item.isAvailable ? 'Available' : 'Sold out'}
                      </span>
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-slate-600 line-clamp-2">
                      {item.description}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={() => toggleMenuAvailability(item.id)}
                      aria-label={`Mark ${item.name} as ${
                        item.isAvailable ? 'sold out' : 'available'
                      }`}
                      className="text-xs font-medium text-slate-600 underline-offset-2 hover:text-slate-900 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {item.isAvailable ? 'Staff: Mark Sold Out' : 'Staff: Restock'}
                    </button>

                    <button
                      type="button"
                      disabled={!item.isAvailable}
                      onClick={() => openCustomizer(item)}
                      aria-label={`Add ${item.name}`}
                      className={`inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        item.isAvailable
                          ? 'bg-emerald-700 text-white hover:bg-emerald-800 cursor-pointer'
                          : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      Add
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Right: Cart, Live Tracker + Staff Controls, History */}
        <aside className="lg:col-span-5 min-w-0 rounded-lg border border-slate-200 bg-white overflow-hidden">
          <div
            role="tablist"
            aria-label="Order workspace"
            className="grid grid-cols-3 border-b border-slate-200 bg-slate-50"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activePane === 'cart'}
              onClick={() => setActivePane('cart')}
              className={`px-3 py-3 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                activePane === 'cart'
                  ? 'border-b-2 border-emerald-700 bg-white text-slate-900'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Cart ({cartCount})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activePane === 'tracker'}
              onClick={() => setActivePane('tracker')}
              className={`px-3 py-3 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                activePane === 'tracker'
                  ? 'border-b-2 border-emerald-700 bg-white text-slate-900'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Live Tracker
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activePane === 'history'}
              onClick={() => setActivePane('history')}
              className={`px-3 py-3 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                activePane === 'history'
                  ? 'border-b-2 border-emerald-700 bg-white text-slate-900'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              History ({orders.length})
            </button>
          </div>

          <div className="p-5">
            {activePane === 'cart' && (
              <div className="space-y-4">
                {formError && (
                  <div
                    role="alert"
                    className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800"
                  >
                    {formError}
                  </div>
                )}

                {cart.length === 0 ? (
                  <div className="py-10 text-center">
                    <ShoppingBag
                      className="mx-auto h-7 w-7 text-slate-400"
                      aria-hidden="true"
                    />
                    <p className="mt-3 text-sm font-semibold text-slate-900">
                      Your tray is empty
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Click Add on any available item to customize add-ons and place a
                      test order.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {cart.map((line) => (
                      <div
                        key={line.key}
                        className="flex items-start justify-between gap-3 py-3 first:pt-0"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900">
                            {line.name}
                          </p>
                          {(line.addons.length > 0 || line.specialInstructions) && (
                            <p className="mt-0.5 text-xs text-slate-500">
                              {[...line.addons, line.specialInstructions]
                                .filter(Boolean)
                                .join(' · ')}
                            </p>
                          )}
                          <p className="mt-1 font-mono text-xs text-slate-700 tabular-nums">
                            {formatINR(line.unitPrice * line.quantity)}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => updateCartQty(line.key, -1)}
                            aria-label={`Decrease quantity of ${line.name}`}
                            className="flex h-7 w-7 items-center justify-center rounded border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            {line.quantity === 1 ? (
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                          </button>
                          <span className="w-6 text-center font-mono text-xs font-semibold tabular-nums">
                            {line.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateCartQty(line.key, 1)}
                            aria-label={`Increase quantity of ${line.name}`}
                            className="flex h-7 w-7 items-center justify-center rounded border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="space-y-3 border-t border-slate-200 pt-4">
                  <div>
                    <label
                      htmlFor="student-name"
                      className="block text-xs font-medium text-slate-700"
                    >
                      Student name
                    </label>
                    <input
                      id="student-name"
                      type="text"
                      value={studentName}
                      onChange={(e) => setStudentName(e.target.value)}
                      placeholder="e.g., Rohan S."
                      className="mt-1 w-full rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="order-notes"
                      className="block text-xs font-medium text-slate-700"
                    >
                      Pickup note (optional)
                    </label>
                    <input
                      id="order-notes"
                      type="text"
                      value={orderNotes}
                      onChange={(e) => setOrderNotes(e.target.value)}
                      placeholder="No cutlery, pack separately..."
                      className="mt-1 w-full rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-600">
                    <span>Estimated ready time</span>
                    <span className="font-mono font-medium tabular-nums">
                      {cartPrepMinutes > 0 ? `${cartPrepMinutes} min` : '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm font-semibold text-slate-900">
                    <span>Subtotal</span>
                    <span className="font-mono tabular-nums">
                      {formatINR(cartSubtotal)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handlePlaceOrder}
                    className="w-full rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 cursor-pointer"
                  >
                    Place Order (POST /orders)
                  </button>
                </div>
              </div>
            )}

            {activePane === 'tracker' && trackedOrder && (
              <div className="space-y-5">
                <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <p className="text-xs font-medium text-slate-500">
                      Pickup token · Order #{trackedOrder.id}
                    </p>
                    <p className="mt-0.5 font-mono text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
                      {trackedOrder.pickupToken}
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      {trackedOrder.studentName}
                      <span aria-hidden="true"> · </span>
                      Est. ready {formatClockTime(trackedOrder.estimatedReadyAt)}
                      <span aria-hidden="true"> · </span>
                      <span className="font-mono tabular-nums">
                        {formatINR(trackedOrder.totalAmount)}
                      </span>
                    </p>
                  </div>
                  <span
                    className={`text-xs font-semibold whitespace-nowrap ${statusLabelClass(
                      trackedOrder.status,
                    )}`}
                  >
                    {trackedOrder.status}
                  </span>
                </div>

                {/* Live status stepper */}
                <ol className="space-y-3" aria-label="Order status progress">
                  {ORDER_STATUS_FLOW.map((step, index) => {
                    const currentIdx = ORDER_STATUS_FLOW.indexOf(trackedOrder.status);
                    const done = index <= currentIdx;
                    const active = index === currentIdx;
                    return (
                      <li key={step} className="flex items-center gap-3">
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                            done
                              ? 'bg-emerald-700 text-white'
                              : 'border border-slate-300 bg-white text-slate-400'
                          }`}
                        >
                          {done ? (
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            index + 1
                          )}
                        </span>
                        <span
                          className={`text-sm ${
                            active
                              ? 'font-semibold text-slate-900'
                              : done
                                ? 'text-slate-700'
                                : 'text-slate-400'
                          }`}
                        >
                          {step}
                        </span>
                      </li>
                    );
                  })}
                </ol>

                {/* Staff one-tap toggle */}
                <div className="rounded-md border border-slate-200 bg-slate-50 p-3.5 space-y-2.5">
                  <p className="text-xs font-semibold text-slate-800">
                    Staff kitchen control (PATCH /orders/{trackedOrder.id}/status)
                  </p>
                  {(() => {
                    const nextStatus = getNextStatus(trackedOrder.status);
                    if (!nextStatus) {
                      return (
                        <p className="text-xs text-slate-600">
                          Order completed and collected. No further transitions allowed.
                        </p>
                      );
                    }
                    return (
                      <button
                        type="button"
                        onClick={() => advanceOrderStatus(trackedOrder.id)}
                        className="w-full rounded-md bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 cursor-pointer"
                      >
                        Advance to {nextStatus}
                      </button>
                    );
                  })()}
                </div>

                {/* Live WebSocket JSON log */}
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-800">
                    WebSocket event stream
                  </p>
                  <div className="max-h-48 overflow-auto rounded-md bg-slate-950 p-3 font-mono text-[11px] leading-5 text-slate-200 space-y-2">
                    {wsLog.map((entry) => (
                      <div key={entry.id} className="border-b border-slate-800 pb-2 last:border-b-0 last:pb-0">
                        <p className="text-emerald-400">{entry.channel}</p>
                        <pre className="overflow-x-auto whitespace-pre text-slate-200">
                          {JSON.stringify(entry.payload, null, 2)}
                        </pre>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activePane === 'history' && (
              <div className="space-y-3">
                {orders.map((order) => (
                  <div
                    key={order.id}
                    className="rounded-md border border-slate-200 p-3.5 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                          {order.pickupToken}{' '}
                          <span className="font-sans text-xs font-normal text-slate-500">
                            · {order.studentName}
                          </span>
                        </p>
                        <p className={`text-xs font-medium ${statusLabelClass(order.status)}`}>
                          {order.status}
                        </p>
                      </div>
                      <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                        {formatINR(order.totalAmount)}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600">
                      {order.items
                        .map((item) => `${item.quantity}x ${item.itemName}`)
                        .join(', ')}
                    </p>

                    <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setTrackedOrderId(order.id);
                          setActivePane('tracker');
                        }}
                        className="text-xs font-semibold text-slate-700 hover:text-slate-900 hover:underline cursor-pointer"
                      >
                        Track order
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReorder(order)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        Reorder
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Item customization modal */}
      {customizing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="customizer-title"
        >
          <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="customizer-title"
                  className="text-lg font-bold text-slate-900"
                >
                  {customizing.name}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                  {formatINR(customizing.price)} · {customizing.prepTimeMinutes} min prep
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCustomizing(null)}
                aria-label="Close customization dialog"
                className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-800">Add-ons</p>
              <div className="flex flex-wrap gap-2">
                {customizing.addonOptions.map((addon) => {
                  const selected = customAddons.includes(addon);
                  return (
                    <button
                      key={addon}
                      type="button"
                      onClick={() => toggleCustomAddon(addon)}
                      aria-pressed={selected}
                      className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                        selected
                          ? 'border-emerald-700 bg-emerald-50 text-emerald-800'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {addon}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="custom-note"
                className="block text-xs font-semibold text-slate-800"
              >
                Special instructions
              </label>
              <input
                id="custom-note"
                type="text"
                value={customNote}
                onChange={(e) => setCustomNote(e.target.value)}
                placeholder="e.g., extra spicy, less sugar..."
                className="mt-1 w-full rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-between border-t border-slate-200 pt-4">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCustomQty((q) => Math.max(1, q - 1))}
                  aria-label="Decrease item quantity"
                  className="flex h-9 w-9 items-center justify-center rounded-md border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <Minus className="h-4 w-4" aria-hidden="true" />
                </button>
                <span className="w-8 text-center font-mono text-sm font-semibold tabular-nums">
                  {customQty}
                </span>
                <button
                  type="button"
                  onClick={() => setCustomQty((q) => Math.min(20, q + 1))}
                  aria-label="Increase item quantity"
                  className="flex h-9 w-9 items-center justify-center rounded-md border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <button
                type="button"
                onClick={confirmAddToCart}
                className="rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 whitespace-nowrap cursor-pointer"
              >
                Add · {formatINR(customizing.price * customQty)}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
