'use client';

import { useState } from 'react';
import { Check, ShoppingBag } from 'lucide-react';
import { useCart } from '@/components/cart/CartProvider';
import { QuantityControl } from '@/components/cart/CartDrawer';
import { GRIND_OPTIONS, formatCLP } from '@/lib/format';

export default function ProductPurchase({ product }) {
  const { addItem, openCart } = useCart();
  const firstAvailable = product.variants.find((v) => v.stock > 0) ?? product.variants[0];
  const [variantId, setVariantId] = useState(firstAvailable?.id);
  const [form, setForm] = useState('grano'); // 'grano' | 'molido'
  const [method, setMethod] = useState('v60');
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  const isCoffee = product.type === 'cafe';
  const variant = product.variants.find((v) => v.id === variantId) ?? firstAvailable;
  const soldOut = !variant || variant.stock <= 0;
  const grind = isCoffee ? (form === 'grano' ? 'grano' : method) : null;
  const grindMethods = GRIND_OPTIONS.filter((g) => g.value !== 'grano');

  function handleAdd() {
    if (soldOut) return;
    addItem({
      variantId: variant.id,
      productSlug: product.slug,
      productName: product.name,
      productType: product.type,
      variantLabel: variant.label,
      grind,
      price: variant.price,
      listPrice: variant.list_price ?? variant.price,
      image: product.image_url,
      stock: variant.stock,
      quantity,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
    openCart();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-baseline flex-wrap gap-x-3 gap-y-1">
        <p className="text-3xl font-bold text-pochi-dark">{formatCLP(variant?.price)}</p>
        {variant?.list_price > variant?.price && (
          <>
            <p className="text-lg text-pochi-gray line-through">{formatCLP(variant.list_price)}</p>
            <span
              className="text-xs font-bold text-white px-2 py-1 rounded-md"
              style={{ backgroundColor: product.discount?.color }}
            >
              {product.discount?.label} −{product.discount?.percent}%
            </span>
          </>
        )}
      </div>

      {/* FORMATO */}
      <fieldset>
        <legend className="text-xs font-bold uppercase tracking-wider text-pochi-dark mb-2">
          {isCoffee ? 'Formato' : 'Presentación'}
        </legend>
        <div className="flex flex-wrap gap-2">
          {product.variants.map((v) => {
            const disabled = v.stock <= 0;
            const selected = v.id === variant?.id;
            return (
              <button
                key={v.id}
                type="button"
                disabled={disabled}
                onClick={() => {
                  setVariantId(v.id);
                  setQuantity(1);
                }}
                className={`px-4 py-2.5 rounded-xl border text-sm font-semibold transition-colors ${
                  selected
                    ? 'bg-pochi-blue text-white border-pochi-blue'
                    : 'bg-white text-pochi-dark border-pochi-border hover:border-pochi-blue'
                } disabled:opacity-40 disabled:line-through disabled:cursor-not-allowed`}
              >
                {v.label}
                <span className={`block text-[11px] font-normal ${selected ? 'text-gray-300' : 'text-pochi-gray'}`}>
                  {disabled ? 'Agotado' : formatCLP(v.price)}
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* MOLIENDA (solo cafés) */}
      {isCoffee && (
        <fieldset>
          <legend className="text-xs font-bold uppercase tracking-wider text-pochi-dark mb-2">
            ¿Cómo lo quieres?
          </legend>
          <div className="grid grid-cols-2 gap-2 max-w-sm">
            {[
              { value: 'grano', label: 'En grano' },
              { value: 'molido', label: 'Molido' },
            ].map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setForm(opt.value)}
                className={`px-4 py-2.5 rounded-xl border text-sm font-semibold transition-colors ${
                  form === opt.value
                    ? 'bg-pochi-blue text-white border-pochi-blue'
                    : 'bg-white text-pochi-dark border-pochi-border hover:border-pochi-blue'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {form === 'molido' && (
            <div className="mt-4">
              <label htmlFor="grind-method" className="text-xs text-pochi-gray">
                Molienda según tu método de preparación
              </label>
              <select
                id="grind-method"
                value={method}
                onChange={(e) => setMethod(e.target.value)}
                className="mt-1 block w-full max-w-sm rounded-xl border border-pochi-border bg-white px-4 py-2.5 text-sm text-pochi-dark focus:outline-none focus:ring-2 focus:ring-pochi-orange"
              >
                {grindMethods.map((g) => (
                  <option key={g.value} value={g.value}>
                    {g.label}
                  </option>
                ))}
              </select>
            </div>
          )}
        </fieldset>
      )}

      {/* CANTIDAD + AGREGAR */}
      <div className="flex flex-wrap items-center gap-4 pt-2">
        <QuantityControl value={quantity} onChange={setQuantity} max={variant?.stock} size="lg" />
        <button
          type="button"
          onClick={handleAdd}
          disabled={soldOut}
          className="flex-1 min-w-[200px] inline-flex items-center justify-center gap-2 bg-pochi-orange hover:bg-pochi-orange-hover text-white font-semibold px-6 py-3.5 rounded-xl text-sm transition-colors shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {added ? <Check className="w-4 h-4" /> : <ShoppingBag className="w-4 h-4" />}
          {soldOut ? 'Agotado' : added ? 'Agregado' : 'Agregar al carrito'}
        </button>
      </div>

      {!soldOut && variant.stock <= 5 && (
        <p className="text-xs text-pochi-orange font-semibold">¡Quedan solo {variant.stock} unidades!</p>
      )}
    </div>
  );
}
