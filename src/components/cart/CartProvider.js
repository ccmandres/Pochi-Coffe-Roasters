'use client';

import { createContext, useCallback, useContext, useMemo, useState, useSyncExternalStore } from 'react';

// ---------- Store en localStorage (sincronizado entre pestañas) ----------
const STORAGE_KEY = 'pochi-cart-v1';
const EMPTY = [];
const listeners = new Set();
let cachedRaw = null;
let cachedItems = EMPTY;

function readItems() {
  const raw = window.localStorage.getItem(STORAGE_KEY) ?? '[]';
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    try {
      const parsed = JSON.parse(raw);
      cachedItems = Array.isArray(parsed) ? parsed : EMPTY;
    } catch {
      cachedItems = EMPTY;
    }
  }
  return cachedItems;
}

function writeItems(items) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  listeners.forEach((listener) => listener());
}

function subscribe(listener) {
  listeners.add(listener);
  const onStorage = (event) => {
    if (event.key === STORAGE_KEY) listener();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

export function cartItemKey(variantId, grind) {
  return `${variantId}:${grind ?? ''}`;
}

// ---------- Contexto ----------
const CartContext = createContext(null);

export function CartProvider({ children }) {
  const items = useSyncExternalStore(subscribe, readItems, () => EMPTY);
  const [isOpen, setIsOpen] = useState(false);

  // item: { variantId, productSlug, productName, productType, variantLabel, grind, price, image, stock, quantity }
  const addItem = useCallback((item) => {
    const current = readItems();
    const key = cartItemKey(item.variantId, item.grind);
    const existing = current.find((i) => i.key === key);
    const max = Math.max(1, Math.min(item.stock ?? 99, 99));
    let next;
    if (existing) {
      next = current.map((i) =>
        i.key === key
          ? { ...i, ...item, key, quantity: Math.min(i.quantity + item.quantity, max) }
          : i
      );
    } else {
      next = [...current, { ...item, key, quantity: Math.min(item.quantity, max) }];
    }
    writeItems(next);
  }, []);

  const updateQuantity = useCallback((key, quantity) => {
    const current = readItems();
    const next = current
      .map((i) => {
        if (i.key !== key) return i;
        const max = Math.max(1, Math.min(i.stock ?? 99, 99));
        return { ...i, quantity: Math.min(Math.max(quantity, 0), max) };
      })
      .filter((i) => i.quantity > 0);
    writeItems(next);
  }, []);

  const removeItem = useCallback((key) => {
    writeItems(readItems().filter((i) => i.key !== key));
  }, []);

  const clearCart = useCallback(() => writeItems([]), []);

  const value = useMemo(() => {
    const count = items.reduce((sum, i) => sum + i.quantity, 0);
    const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
    return {
      items,
      count,
      subtotal,
      isOpen,
      openCart: () => setIsOpen(true),
      closeCart: () => setIsOpen(false),
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
    };
  }, [items, isOpen, addItem, updateQuantity, removeItem, clearCart]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart debe usarse dentro de <CartProvider>');
  return ctx;
}
