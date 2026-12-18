import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateOrderTotal, validateOrderInput, assertValidOrderInput, formatMoney, formatDate } from '../js/logic.js';

test('bring-to-shop order has no pickup fee', () => {
  assert.deepEqual(calculateOrderTotal({ serviceId: 'wash', weight: 2, dropoffMethod: 'Bring to Shop' }), { serviceTotal: 60, pickupFee: 0, total: 60 });
});
test('request-pickup order adds exactly PHP 20', () => {
  assert.deepEqual(calculateOrderTotal({ serviceId: 'wash', weight: 2, dropoffMethod: 'Request Pickup' }), { serviceTotal: 60, pickupFee: 20, total: 80 });
});
test('invalid weight throws an error', () => {
  assert.throws(() => calculateOrderTotal({ serviceId: 'wash', weight: 0 }), /Weight/);
});
test('pickup address is required only for requested pickup', () => {
  const base = { serviceId: 'wash', weight: 2, preferredDate: '2027-01-15', contactNumber: '09123456789', dropoffMethod: 'Bring to Shop' };
  assert.equal(Object.hasOwn(validateOrderInput(base), 'pickupAddress'), false);
  assert.equal(validateOrderInput({ ...base, dropoffMethod: 'Request Pickup' }).pickupAddress, 'Enter a complete pickup address.');
});
test('money uses Philippine peso formatting', () => {
  assert.match(formatMoney(20), /₱/);
});
test('date formatting returns a readable Philippine date', () => {
  assert.equal(typeof formatDate('2027-01-15'), 'string');
});

test('assertValidOrderInput throws for invalid pickup address', () => {
  assert.throws(() => assertValidOrderInput({ serviceId: 'wash', weight: 2, preferredDate: '2027-01-15', contactNumber: '09123456789', dropoffMethod: 'Request Pickup' }), /pickup address/i);
});
