/**
 * Pure domain logic mirroring the CAFE FastAPI backend contract.
 * Kept framework-free so it can be unit tested directly with node:test.
 */

export type MenuCategory = 'Breakfast' | 'Snacks' | 'Meals' | 'Beverages';

export type OrderStatus =
  | 'Placed'
  | 'Preparing'
  | 'Ready for Pickup'
  | 'Collected';

export const MENU_CATEGORIES: readonly MenuCategory[] = [
  'Breakfast',
  'Snacks',
  'Meals',
  'Beverages',
];

export const ORDER_STATUS_FLOW: readonly OrderStatus[] = [
  'Placed',
  'Preparing',
  'Ready for Pickup',
  'Collected',
];

export interface MenuItem {
  id: number;
  name: string;
  description: string;
  category: MenuCategory;
  price: number;
  prepTimeMinutes: number;
  isAvailable: boolean;
  isVeg: boolean;
  addonOptions: string[];
}

export interface CartLine {
  key: string;
  menuItemId: number;
  name: string;
  unitPrice: number;
  prepTimeMinutes: number;
  quantity: number;
  addons: string[];
  specialInstructions: string;
}

export interface OrderLine {
  id: number;
  menuItemId: number;
  itemName: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  addons: string[];
  specialInstructions: string;
}

export interface OrderRecord {
  id: number;
  pickupToken: string;
  studentName: string;
  status: OrderStatus;
  totalAmount: number;
  estimatedPrepMinutes: number;
  estimatedReadyAt: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
  items: OrderLine[];
}

export interface WebSocketOrderEvent {
  event: 'snapshot' | 'order_created' | 'status_updated';
  order_id: number;
  pickup_token: string;
  status: OrderStatus;
  estimated_ready_at: string;
  updated_at: string;
  total_amount: number;
  student_name: string;
}

export const INITIAL_MENU: MenuItem[] = [
  {
    id: 1,
    name: 'Masala Dosa',
    description:
      'Crispy rice crepe stuffed with spiced potato masala, served with sambar and coconut chutney.',
    category: 'Breakfast',
    price: 50,
    prepTimeMinutes: 8,
    isAvailable: true,
    isVeg: true,
    addonOptions: ['Extra Chutney', 'Extra Ghee', 'Crisp Roast'],
  },
  {
    id: 2,
    name: 'Idli Sambar (2 pcs)',
    description:
      'Soft steamed rice cakes with hot lentil sambar and fresh mint-coconut chutney.',
    category: 'Breakfast',
    price: 30,
    prepTimeMinutes: 4,
    isAvailable: true,
    isVeg: true,
    addonOptions: ['Extra Sambar', 'Podi & Ghee'],
  },
  {
    id: 3,
    name: 'Ven Pongal',
    description:
      'Comforting ghee-roasted rice and moong dal tempered with black pepper, ginger, and cashews.',
    category: 'Breakfast',
    price: 45,
    prepTimeMinutes: 5,
    isAvailable: true,
    isVeg: true,
    addonOptions: ['Extra Ghee', 'Add Medu Vada'],
  },
  {
    id: 4,
    name: 'Veg Puff',
    description:
      'Flaky golden baked pastry filled with spiced mixed vegetables and pepper.',
    category: 'Snacks',
    price: 20,
    prepTimeMinutes: 2,
    isAvailable: true,
    isVeg: true,
    addonOptions: ['Warm It Up', 'Extra Ketchup'],
  },
  {
    id: 5,
    name: 'Punjabi Samosa (2 pcs)',
    description:
      'Crisp triangular pastry stuffed with potato-pea filling, paired with sweet and spicy chutneys.',
    category: 'Snacks',
    price: 25,
    prepTimeMinutes: 3,
    isAvailable: true,
    isVeg: true,
    addonOptions: ['Extra Spicy', 'Green Chutney', 'No Sweet Chutney'],
  },
  {
    id: 6,
    name: 'Paneer Kathi Roll',
    description:
      'Char-grilled paneer strips tossed with peppers and mint mayo wrapped in a soft paratha.',
    category: 'Snacks',
    price: 70,
    prepTimeMinutes: 9,
    isAvailable: true,
    isVeg: true,
    addonOptions: ['Extra Spicy', 'No Onion', 'Extra Cheese'],
  },
  {
    id: 7,
    name: 'Veg Fried Rice',
    description:
      'Wok-tossed basmati rice with crunchy carrots, beans, spring onions, and soy-pepper glaze.',
    category: 'Meals',
    price: 80,
    prepTimeMinutes: 10,
    isAvailable: true,
    isVeg: true,
    addonOptions: ['Extra Spicy', 'Schezwan Sauce', 'Add Egg'],
  },
  {
    id: 8,
    name: 'South Indian Meals',
    description:
      'Steamed rice, sambar, rasam, poriyal, kootu, curd, pickle, and crisp appalam.',
    category: 'Meals',
    price: 90,
    prepTimeMinutes: 6,
    isAvailable: true,
    isVeg: true,
    addonOptions: ['Extra Rice', 'Extra Sambar', 'Add Sweet'],
  },
  {
    id: 9,
    name: 'Chole Bhature',
    description:
      'Slow-simmered chickpea curry served with two fluffy fried bhature and pickled onions.',
    category: 'Meals',
    price: 75,
    prepTimeMinutes: 11,
    isAvailable: false,
    isVeg: true,
    addonOptions: ['Extra Spicy', 'Extra Bhatura', 'No Onion'],
  },
  {
    id: 10,
    name: 'Cold Coffee',
    description:
      'Chilled espresso blended with milk, light cocoa, and creamy froth.',
    category: 'Beverages',
    price: 45,
    prepTimeMinutes: 4,
    isAvailable: true,
    isVeg: true,
    addonOptions: ['Less Sugar', 'No Ice', 'Extra Coffee Shot'],
  },
  {
    id: 11,
    name: 'Degree Filter Coffee',
    description:
      'Traditional South Indian decoction coffee frothed hot in brass tumbler.',
    category: 'Beverages',
    price: 20,
    prepTimeMinutes: 3,
    isAvailable: true,
    isVeg: true,
    addonOptions: ['Less Sugar', 'Extra Strong', 'No Sugar'],
  },
  {
    id: 12,
    name: 'Mango Lassi',
    description:
      'Thick sweet yogurt blended with ripe Alphonso mango pulp and a pinch of cardamom.',
    category: 'Beverages',
    price: 50,
    prepTimeMinutes: 3,
    isAvailable: true,
    isVeg: true,
    addonOptions: ['Less Sugar', 'Less Ice'],
  },
];

export function filterMenu(
  items: MenuItem[],
  options: {
    category: MenuCategory | 'All';
    search: string;
    availableOnly: boolean;
  },
): MenuItem[] {
  const query = options.search.trim().toLowerCase();
  return items.filter((item) => {
    if (options.category !== 'All' && item.category !== options.category) {
      return false;
    }
    if (options.availableOnly && !item.isAvailable) {
      return false;
    }
    if (!query) {
      return true;
    }
    return (
      item.name.toLowerCase().includes(query) ||
      item.description.toLowerCase().includes(query) ||
      item.category.toLowerCase().includes(query)
    );
  });
}

export function buildCartLineKey(
  menuItemId: number,
  addons: string[],
  specialInstructions: string,
): string {
  const normalizedAddons = [...addons].sort().join('|').toLowerCase();
  const note = specialInstructions.trim().toLowerCase();
  return `${menuItemId}::${normalizedAddons}::${note}`;
}

export function calculateCartSubtotal(lines: CartLine[]): number {
  const total = lines.reduce(
    (sum, line) => sum + line.unitPrice * line.quantity,
    0,
  );
  return Math.round(total * 100) / 100;
}

export function calculateEstimatedPrepMinutes(
  lines: CartLine[],
  activeOrderCount: number,
): number {
  if (lines.length === 0) {
    return 0;
  }
  const maxItemPrep = Math.max(...lines.map((line) => line.prepTimeMinutes));
  const queueBuffer = Math.floor(Math.max(0, activeOrderCount) / 3) * 2;
  return maxItemPrep + queueBuffer;
}

export function generatePickupToken(
  existingOrderCount: number,
  usedTokens: Set<string>,
): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let offset = 0;
  while (offset < 2600) {
    const letterIndex =
      Math.floor((existingOrderCount + 11 + offset) / 90) % alphabet.length;
    const digits = 10 + ((existingOrderCount + 12 + offset) % 90);
    const candidate = `#${alphabet[letterIndex]}${digits}`;
    if (!usedTokens.has(candidate)) {
      return candidate;
    }
    offset += 1;
  }
  throw new Error('Unable to allocate unique pickup token');
}

export function canTransitionStatus(
  current: OrderStatus,
  target: OrderStatus,
): boolean {
  const currentIdx = ORDER_STATUS_FLOW.indexOf(current);
  const targetIdx = ORDER_STATUS_FLOW.indexOf(target);
  return currentIdx !== -1 && targetIdx !== -1 && targetIdx >= currentIdx;
}

export function getNextStatus(current: OrderStatus): OrderStatus | null {
  const currentIdx = ORDER_STATUS_FLOW.indexOf(current);
  if (currentIdx === -1 || currentIdx >= ORDER_STATUS_FLOW.length - 1) {
    return null;
  }
  return ORDER_STATUS_FLOW[currentIdx + 1];
}

export function createOrderRecord(params: {
  id: number;
  studentName: string;
  notes: string;
  cart: CartLine[];
  menu: MenuItem[];
  existingOrders: OrderRecord[];
  now?: Date;
}): OrderRecord {
  if (params.cart.length === 0) {
    throw new Error('Order must contain at least one item.');
  }

  const menuMap = new Map(params.menu.map((item) => [item.id, item]));
  const items: OrderLine[] = params.cart.map((line, index) => {
    const source = menuMap.get(line.menuItemId);
    if (!source) {
      throw new Error(`Menu item #${line.menuItemId} not found.`);
    }
    if (!source.isAvailable) {
      throw new Error(`'${source.name}' is currently sold out.`);
    }
    const lineTotal = Math.round(source.price * line.quantity * 100) / 100;
    return {
      id: index + 1,
      menuItemId: source.id,
      itemName: source.name,
      unitPrice: source.price,
      quantity: line.quantity,
      lineTotal,
      addons: [...line.addons],
      specialInstructions: line.specialInstructions.trim(),
    };
  });

  const activeOrders = params.existingOrders.filter(
    (order) => order.status === 'Placed' || order.status === 'Preparing',
  ).length;
  const maxPrep = Math.max(
    ...items.map((line) => menuMap.get(line.menuItemId)!.prepTimeMinutes),
  );
  const estimatedPrepMinutes = maxPrep + Math.floor(activeOrders / 3) * 2;
  const now = params.now ?? new Date();
  const readyAt = new Date(now.getTime() + estimatedPrepMinutes * 60_000);
  const usedTokens = new Set(params.existingOrders.map((o) => o.pickupToken));
  const totalAmount =
    Math.round(items.reduce((sum, item) => sum + item.lineTotal, 0) * 100) / 100;

  return {
    id: params.id,
    pickupToken: generatePickupToken(params.existingOrders.length, usedTokens),
    studentName: params.studentName.trim() || 'Student',
    status: 'Placed',
    totalAmount,
    estimatedPrepMinutes,
    estimatedReadyAt: readyAt.toISOString(),
    notes: params.notes.trim(),
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
    items,
  };
}

export function buildWebSocketPayload(
  event: WebSocketOrderEvent['event'],
  order: OrderRecord,
): WebSocketOrderEvent {
  return {
    event,
    order_id: order.id,
    pickup_token: order.pickupToken,
    status: order.status,
    estimated_ready_at: order.estimatedReadyAt,
    updated_at: order.updatedAt,
    total_amount: order.totalAmount,
    student_name: order.studentName,
  };
}

export function formatINR(amount: number): string {
  return `₹${amount.toFixed(0)}`;
}

export function formatClockTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return '--:--';
  }
  return date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}
