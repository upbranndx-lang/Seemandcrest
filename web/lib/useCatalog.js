'use client';
import { useSyncExternalStore } from 'react';
import { getCart, subscribeCart } from './cart';

// CartBoot hydrates the cart and handles session sync once in the root layout.
function snapshot() {
  const { ready, catalog } = getCart();
  return ready ? catalog : null;
}

export function useCatalog() {
  return useSyncExternalStore(subscribeCart, snapshot, () => null);
}
