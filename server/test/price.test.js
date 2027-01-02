import test from 'node:test';
import assert from 'node:assert/strict';
import { discountOk } from '../src/price.js';

test('a discounted price must be lower than the original, and sent with it', () => {
  assert.ok(discountOk({ price: 199 }));
  assert.ok(discountOk({ price: 199, compare_at_price: null }));
  assert.ok(discountOk({ price: 149, compare_at_price: 199 }));
  assert.ok(!discountOk({ price: 199, compare_at_price: 199 }));
  assert.ok(!discountOk({ price: 249, compare_at_price: 199 }));
  assert.ok(!discountOk({ compare_at_price: 199 }));
});
