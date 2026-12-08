'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useCart } from '@/components/cart/CartProvider';
import { formatCLP, grindLabel } from '@/lib/format';

export default function CartDrawer() {
  const { items, subtotal, isOpen, closeCart, updateQuantity, removeItem } = useCart();

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => e.key === 'Escape' && closeCart();
    document.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [isOpen, closeCart]);

  return (
    <div
      className={`fixed inset-0 z-[60] ${isOpen ? '' : 'pointer-events-none'}`}
      aria-hidden={!isOpen}
    >
      {/* Fondo */}
      <div
        onClick={closeCart}
        className={`absolute inset-0 bg-pochi-blue/50 transition-opacity ${isOpen ? 'opacity-100' : 'opacity-0'}`}
      />

      {/* Panel */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Carrito de compras"
        className={`absolute right-0 top-0 h-full w-full max-w-md bg-white shadow-2xl flex flex-col transition-transform duration-300 ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-6 h-20 border-b border-pochi-border">
          <h2 className="text-xl font-serif font-bold text-pochi-blue">Tu carrito</h2>
          <button onClick={closeCart} aria-label="Cerrar carrito" className="text-pochi-dark hover:text-pochi-orange">
            <X className="w-6 h-6" />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-4 px-6 text-center">
            <ShoppingBag className="w-12 h-12 text-pochi-border" />
            <p className="text-sm text-pochi-gray">Tu carrito está vacío.</p>
            <Link
              href="/tienda"
              onClick={closeCart}
              className="bg-pochi-orange hover:bg-pochi-orange-hover text-white font-semibold px-6 py-3 rounded-full text-sm"
            >
              Ver la tienda
            </Link>
          </div>
        ) : (
          <>
            <ul className="flex-1 overflow-y-auto divide-y divide-pochi-border px-6">
              {items.map((item) => (
                <li key={item.key} className="py-4 flex gap-4">
                  <img
                    src={item.image}
                    alt={item.productName}
                    className="w-20 h-20 rounded-xl object-cover bg-pochi-cream shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between gap-2">
                      <Link
                        href={`/productos/${item.productSlug}`}
                        onClick={closeCart}
                        className="font-serif font-bold text-pochi-dark hover:text-pochi-orange truncate"
                      >
                        {item.productName}
                      </Link>
                      <button
                        onClick={() => removeItem(item.key)}
                        aria-label={`Quitar ${item.productName}`}
                        className="text-pochi-gray hover:text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-pochi-gray mt-0.5">
                      {item.variantLabel}
                      {item.grind ? ` · ${grindLabel(item.grind, { short: true })}` : ''}
                    </p>
                    <div className="flex items-center justify-between mt-3">
                      <QuantityControl
                        value={item.quantity}
                        max={item.stock}
                        onChange={(q) => updateQuantity(item.key, q)}
                      />
                      <span className="text-sm font-bold text-pochi-dark">
                        {formatCLP(item.price * item.quantity)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <div className="border-t border-pochi-border p-6 space-y-4 bg-pochi-cream">
              <div className="flex justify-between text-sm">
                <span className="text-pochi-gray">Subtotal</span>
                <span className="font-bold text-pochi-dark text-lg">{formatCLP(subtotal)}</span>
              </div>
              <p className="text-xs text-pochi-gray">
                El envío se calcula en el checkout. Pago solo por transferencia bancaria.
              </p>
              <Link
                href="/checkout"
                onClick={closeCart}
                className="block text-center w-full bg-pochi-orange hover:bg-pochi-orange-hover text-white font-semibold py-3.5 rounded-xl text-sm transition-colors"
              >
                Ir a pagar
              </Link>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}

export function QuantityControl({ value, onChange, max = 99, size = 'sm' }) {
  const limit = Math.max(1, Math.min(max ?? 99, 99));
  const btn = size === 'sm' ? 'w-7 h-7' : 'w-10 h-10';
  return (
    <div className="inline-flex items-center border border-pochi-border rounded-lg bg-white">
      <button
        type="button"
        onClick={() => onChange(value - 1)}
        className={`${btn} flex items-center justify-center text-pochi-dark hover:text-pochi-orange disabled:opacity-40`}
        aria-label="Disminuir cantidad"
        disabled={value <= 1 && size !== 'sm'}
      >
        <Minus className="w-3.5 h-3.5" />
      </button>
      <span className="w-8 text-center text-sm font-semibold text-pochi-dark">{value}</span>
      <button
        type="button"
        onClick={() => onChange(Math.min(value + 1, limit))}
        className={`${btn} flex items-center justify-center text-pochi-dark hover:text-pochi-orange disabled:opacity-40`}
        aria-label="Aumentar cantidad"
        disabled={value >= limit}
      >
        <Plus className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
