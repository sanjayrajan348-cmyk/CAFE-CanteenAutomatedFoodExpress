import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_MENU,
  buildCartLineKey,
  buildWebSocketPayload,
  calculateCartSubtotal,
  calculateEstimatedPrepMinutes,
  canTransitionStatus,
  createOrderRecord,
  filterMenu,
  generatePickupToken,
  getNextStatus,
} from './cafeEngine';
import { buildZipBytes } from './zipExport';

test('filterMenu filters by category, search text, and availability', () => {
  const breakfast = filterMenu(INITIAL_MENU, {
    category: 'Breakfast',
    search: '',
    availableOnly: false,
  });
  assert.equal(breakfast.length, 3);
  assert.ok(breakfast.every((item) => item.category === 'Breakfast'));

  const masala = filterMenu(INITIAL_MENU, {
    category: 'All',
    search: 'masala',
    availableOnly: true,
  });
  assert.equal(masala.length, 1);
  assert.equal(masala[0].name, 'Masala Dosa');

  const mealsAvailable = filterMenu(INITIAL_MENU, {
    category: 'Meals',
    search: '',
    availableOnly: true,
  });
  assert.equal(mealsAvailable.length, 2); // Chole Bhature is seeded sold out
});

test('cart line key normalizes addon ordering and instructions', () => {
  const k1 = buildCartLineKey(1, ['Extra Ghee', 'Extra Chutney'], ' Crisp ');
  const k2 = buildCartLineKey(1, ['Extra Chutney', 'Extra Ghee'], 'crisp');
  assert.equal(k1, k2);
});

test('cart subtotal and prep time with active queue buffer calculate accurately', () => {
  const lines = [
    {
      key: '1',
      menuItemId: 1,
      name: 'Masala Dosa',
      unitPrice: 50,
      prepTimeMinutes: 8,
      quantity: 2,
      addons: [],
      specialInstructions: '',
    },
    {
      key: '10',
      menuItemId: 10,
      name: 'Cold Coffee',
      unitPrice: 45,
      prepTimeMinutes: 4,
      quantity: 1,
      addons: ['Less Sugar'],
      specialInstructions: '',
    },
  ];
  assert.equal(calculateCartSubtotal(lines), 145);
  assert.equal(calculateEstimatedPrepMinutes(lines, 0), 8);
  assert.equal(calculateEstimatedPrepMinutes(lines, 3), 10);
  assert.equal(calculateEstimatedPrepMinutes(lines, 6), 12);
});

test('pickup token generation formats #A12 tokens and avoids collisions', () => {
  const used = new Set<string>();
  const first = generatePickupToken(0, used);
  assert.match(first, /^#[A-Z][1-9][0-9]$/);
  used.add(first);
  const second = generatePickupToken(0, used);
  assert.notEqual(first, second);
  assert.match(second, /^#[A-Z][1-9][0-9]$/);
});

test('order lifecycle transitions strictly forward', () => {
  assert.equal(canTransitionStatus('Placed', 'Preparing'), true);
  assert.equal(canTransitionStatus('Preparing', 'Ready for Pickup'), true);
  assert.equal(canTransitionStatus('Ready for Pickup', 'Collected'), true);
  assert.equal(canTransitionStatus('Ready for Pickup', 'Placed'), false);
  assert.equal(canTransitionStatus('Collected', 'Preparing'), false);

  assert.equal(getNextStatus('Placed'), 'Preparing');
  assert.equal(getNextStatus('Preparing'), 'Ready for Pickup');
  assert.equal(getNextStatus('Ready for Pickup'), 'Collected');
  assert.equal(getNextStatus('Collected'), null);
});

test('createOrderRecord rejects sold-out items and recomputes authoritative totals', () => {
  const soldOutCart = [
    {
      key: '9',
      menuItemId: 9, // Chole Bhature is unavailable
      name: 'Chole Bhature',
      unitPrice: 1,
      prepTimeMinutes: 11,
      quantity: 1,
      addons: [],
      specialInstructions: '',
    },
  ];
  assert.throws(() =>
    createOrderRecord({
      id: 1,
      studentName: 'Aarav',
      notes: '',
      cart: soldOutCart,
      menu: INITIAL_MENU,
      existingOrders: [],
    }),
  );

  const tamperedCart = [
    {
      key: '1',
      menuItemId: 1,
      name: 'Masala Dosa',
      unitPrice: 1, // Should be ignored in favor of menu price 50
      prepTimeMinutes: 1,
      quantity: 2,
      addons: ['Extra Chutney'],
      specialInstructions: 'Less oil',
    },
  ];
  const order = createOrderRecord({
    id: 7,
    studentName: 'Priya',
    notes: 'Counter A',
    cart: tamperedCart,
    menu: INITIAL_MENU,
    existingOrders: [],
    now: new Date('2026-12-29T10:00:00.000Z'),
  });
  assert.equal(order.totalAmount, 100);
  assert.equal(order.estimatedPrepMinutes, 8);
  assert.equal(order.status, 'Placed');

  const event = buildWebSocketPayload('status_updated', order);
  assert.equal(event.order_id, 7);
  assert.equal(event.pickup_token, order.pickupToken);
  assert.equal(event.status, 'Placed');
});

test('buildZipBytes creates a valid PK zip header and end record', () => {
  const zip = buildZipBytes([
    { path: 'backend/requirements.txt', content: 'fastapi==0.115.12\n' },
    { path: 'README.md', content: '# CAFE\n' },
  ]);
  assert.equal(zip[0], 0x50); // 'P'
  assert.equal(zip[1], 0x4b); // 'K'
  assert.equal(zip[2], 0x03);
  assert.equal(zip[3], 0x04);
  assert.ok(zip.length > 100);
});
