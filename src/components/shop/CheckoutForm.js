'use client';

import { useActionState, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Gift, Landmark, Loader2, Store, Truck } from 'lucide-react';
import { useCart } from '@/components/cart/CartProvider';
import { placeOrder } from '@/app/checkout/actions';
import { formatCLP, grindLabel } from '@/lib/format';

const inputClass =
  'mt-1 block w-full rounded-xl border border-pochi-border bg-white px-4 py-2.5 text-sm text-pochi-dark placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-pochi-orange';

export default function CheckoutForm({ shippingCost, pickupAddress, prices = {}, freeShippingMin = null, shippingNotice = null }) {
  const router = useRouter();
  const { items, clearCart } = useCart();
  const [state, formAction, pending] = useActionState(placeOrder, null);
  const [delivery, setDelivery] = useState('despacho');
  const [isGift, setIsGift] = useState(Boolean(state?.values?.is_gift));

  useEffect(() => {
    if (state?.orderId) {
      clearCart();
      router.replace(`/pedido/${state.orderId}`);
    }
  }, [state, clearCart, router]);

  // Precio vigente de cada ítem (con la promoción actual); el definitivo lo calcula la base de datos.
  const lines = items.map((item) => {
    const current = prices[item.variantId];
    const price = current?.price ?? item.price;
    const listPrice = current?.listPrice ?? item.listPrice ?? price;
    return { ...item, price, listPrice, promo: current?.promo ?? null, unavailable: !current };
  });
  const subtotal = lines.reduce((s, l) => s + l.price * l.quantity, 0);
  const savings = lines.reduce((s, l) => s + (l.listPrice - l.price) * l.quantity, 0);
  const freeShipping = freeShippingMin != null && subtotal >= freeShippingMin;
  const shipping = delivery === 'despacho' && !freeShipping ? shippingCost : 0;
  const total = subtotal + shipping;
  const missingForFree = freeShippingMin != null && !freeShipping ? freeShippingMin - subtotal : 0;
  const v = state?.values ?? {};

  if (state?.orderId) {
    return (
      <div className="bg-white rounded-2xl border border-pochi-border p-10 text-center space-y-3">
        <Loader2 className="w-8 h-8 animate-spin text-pochi-orange mx-auto" />
        <p className="font-semibold text-pochi-dark">¡Pedido creado! Abriendo tu orden de compra…</p>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-pochi-border p-10 text-center space-y-4">
        <p className="text-pochi-gray">Tu carrito está vacío.</p>
        <Link
          href="/tienda"
          className="inline-block bg-pochi-orange hover:bg-pochi-orange-hover text-white font-semibold px-6 py-3 rounded-full text-sm"
        >
          Ir a la tienda
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <input
        type="hidden"
        name="items"
        value={JSON.stringify(items.map(({ variantId, grind, quantity }) => ({ variantId, grind, quantity })))}
      />

      {/* DATOS DEL CLIENTE */}
      <div className="lg:col-span-7 space-y-6">
        <fieldset className="bg-white rounded-2xl border border-pochi-border p-6 space-y-4">
          <legend className="text-lg font-serif font-bold text-pochi-blue px-1">Tus datos</legend>
          <label className="block text-sm font-medium text-pochi-dark">
            Nombre completo
            <input name="customer_name" required minLength={2} maxLength={120} defaultValue={v.customer_name} autoComplete="name" className={inputClass} />
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block text-sm font-medium text-pochi-dark">
              Correo
              <input name="email" type="email" required maxLength={200} defaultValue={v.email} autoComplete="email" className={inputClass} />
            </label>
            <label className="block text-sm font-medium text-pochi-dark">
              Teléfono (WhatsApp)
              <input name="phone" type="tel" required placeholder="+56 9 1234 5678" defaultValue={v.phone} autoComplete="tel" className={inputClass} />
            </label>
          </div>
        </fieldset>

        <fieldset className="bg-white rounded-2xl border border-pochi-border p-6 space-y-4">
          <legend className="text-lg font-serif font-bold text-pochi-blue px-1">Entrega</legend>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              {
                value: 'despacho',
                label: 'Despacho a domicilio',
                note: freeShipping ? 'Gratis por promoción' : formatCLP(shippingCost),
                icon: Truck,
              },
              { value: 'retiro', label: 'Retiro en tostaduría', note: 'Gratis', icon: Store },
            ].map((opt) => (
              <label
                key={opt.value}
                className={`flex items-center gap-3 rounded-xl border px-4 py-3 cursor-pointer transition-colors ${
                  delivery === opt.value ? 'border-pochi-orange bg-orange-50' : 'border-pochi-border hover:border-pochi-blue'
                }`}
              >
                <input
                  type="radio"
                  name="delivery_method"
                  value={opt.value}
                  checked={delivery === opt.value}
                  onChange={() => setDelivery(opt.value)}
                  className="accent-pochi-orange"
                />
                <opt.icon className="w-5 h-5 text-pochi-blue" />
                <span className="text-sm">
                  <span className="block font-semibold text-pochi-dark">{opt.label}</span>
                  <span className="text-pochi-gray">{opt.note}</span>
                </span>
              </label>
            ))}
          </div>

          {delivery === 'despacho' ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="block text-sm font-medium text-pochi-dark sm:col-span-2">
                Dirección
                <input name="address" required placeholder="Calle, número, depto." defaultValue={v.address} autoComplete="street-address" className={inputClass} />
              </label>
              <label className="block text-sm font-medium text-pochi-dark">
                Comuna
                <input name="comuna" required defaultValue={v.comuna} className={inputClass} />
              </label>
            </div>
          ) : (
            <p className="text-sm text-pochi-gray">
              Retiro en: <span className="text-pochi-dark font-medium">{pickupAddress}</span>. Coordinamos el horario por WhatsApp.
            </p>
          )}

          {shippingNotice && delivery === 'despacho' && (
            <p className="text-xs rounded-xl bg-amber-50 border border-amber-200 text-amber-900 px-3 py-2">{shippingNotice}</p>
          )}

          <label className="block text-sm font-medium text-pochi-dark">
            Notas (opcional)
            <textarea name="notes" rows={3} maxLength={1000} defaultValue={v.notes} className={inputClass} />
          </label>
        </fieldset>

        <fieldset className="bg-white rounded-2xl border border-pochi-border p-6 space-y-4">
          <legend className="text-lg font-serif font-bold text-pochi-blue px-1">¿Es para regalo?</legend>
          <label className="flex items-center gap-3 text-sm font-medium text-pochi-dark cursor-pointer">
            <input
              type="checkbox"
              name="is_gift"
              checked={isGift}
              onChange={(e) => setIsGift(e.target.checked)}
              className="accent-pochi-orange w-4 h-4"
            />
            <Gift className="w-5 h-5 text-pochi-orange" />
            Sí, es un regalo
          </label>
          {isGift && (
            <label className="block text-sm font-medium text-pochi-dark">
              Mensaje para la tarjeta (opcional)
              <textarea
                name="gift_message"
                rows={3}
                maxLength={300}
                defaultValue={v.gift_message}
                placeholder="¡Feliz Navidad! Con cariño, …"
                className={inputClass}
              />
              <span className="block text-xs text-pochi-gray mt-1">Lo escribimos a mano en una tarjeta. Máximo 300 caracteres.</span>
            </label>
          )}
        </fieldset>
      </div>

      {/* RESUMEN */}
      <aside className="lg:col-span-5 bg-white rounded-2xl border border-pochi-border p-6 space-y-5 lg:sticky lg:top-28">
        <h2 className="text-lg font-serif font-bold text-pochi-blue">Resumen del pedido</h2>
        <ul className="divide-y divide-pochi-border">
          {lines.map((item) => (
            <li key={item.key} className="py-3 flex justify-between gap-4 text-sm">
              <span>
                <span className="font-semibold text-pochi-dark">
                  {item.quantity} × {item.productName}
                </span>
                <span className="block text-xs text-pochi-gray">
                  {item.variantLabel}
                  {item.grind ? ` · ${grindLabel(item.grind, { short: true })}` : ''}
                </span>
                {item.promo && item.listPrice > item.price && (
                  <span className="block text-xs font-semibold text-emerald-700">Precio {item.promo}</span>
                )}
                {item.unavailable && (
                  <span className="block text-xs font-semibold text-red-700">Ya no está disponible: quítalo del carrito</span>
                )}
              </span>
              <span className="text-right whitespace-nowrap">
                <span className="block font-semibold text-pochi-dark">{formatCLP(item.price * item.quantity)}</span>
                {item.listPrice > item.price && (
                  <span className="block text-xs text-pochi-gray line-through">{formatCLP(item.listPrice * item.quantity)}</span>
                )}
              </span>
            </li>
          ))}
        </ul>

        {delivery === 'despacho' && missingForFree > 0 && (
          <p className="rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs px-3 py-2">
            Te faltan <strong>{formatCLP(missingForFree)}</strong> para el despacho gratis.
          </p>
        )}

        <dl className="space-y-2 text-sm border-t border-pochi-border pt-4">
          <div className="flex justify-between">
            <dt className="text-pochi-gray">Subtotal</dt>
            <dd className="text-pochi-dark">{formatCLP(subtotal)}</dd>
          </div>
          {savings > 0 && (
            <div className="flex justify-between text-emerald-700 font-medium">
              <dt>Ahorras con la promoción</dt>
              <dd>−{formatCLP(savings)}</dd>
            </div>
          )}
          <div className="flex justify-between">
            <dt className="text-pochi-gray">Envío</dt>
            <dd className="text-pochi-dark">
              {shipping ? (
                formatCLP(shipping)
              ) : delivery === 'despacho' && shippingCost > 0 ? (
                <>
                  <span className="line-through text-pochi-gray mr-1">{formatCLP(shippingCost)}</span>
                  <span className="text-emerald-700 font-semibold">Gratis</span>
                </>
              ) : (
                'Gratis'
              )}
            </dd>
          </div>
          <div className="flex justify-between text-base font-bold pt-2">
            <dt className="text-pochi-dark">Total</dt>
            <dd className="text-pochi-dark">{formatCLP(total)}</dd>
          </div>
        </dl>

        <div className="flex gap-3 rounded-xl bg-pochi-cream border border-pochi-border p-4 text-xs text-pochi-gray">
          <Landmark className="w-5 h-5 text-pochi-orange shrink-0" />
          <p>
            <strong className="text-pochi-dark">Pago solo por transferencia.</strong> Al confirmar se genera tu orden
            de compra con los datos bancarios. Luego nos envías el comprobante por WhatsApp y preparamos tu pedido.
          </p>
        </div>

        {state?.error && (
          <p role="alert" className="rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3">
            {state.error}
          </p>
        )}

        <button
          type="submit"
          disabled={pending || Boolean(state?.orderId)}
          className="w-full inline-flex items-center justify-center gap-2 bg-pochi-orange hover:bg-pochi-orange-hover text-white font-semibold py-3.5 rounded-xl text-sm transition-colors disabled:opacity-60"
        >
          {(pending || state?.orderId) && <Loader2 className="w-4 h-4 animate-spin" />}
          Confirmar pedido
        </button>
        <p className="text-[11px] text-pochi-gray text-center">
          Los precios y el stock se verifican al confirmar.
        </p>
      </aside>
    </form>
  );
}
