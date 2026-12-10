// Lógica de promociones compartida entre servidor y cliente (solo para mostrar).
// El precio que se cobra lo calcula create_order en la base de datos con la MISMA fórmula.
import { formatCLP } from '@/lib/format';

// "25 de diciembre" en hora de Chile
export function formatPromoDate(value) {
  return new Intl.DateTimeFormat('es-CL', { timeZone: 'America/Santiago', day: 'numeric', month: 'long' }).format(
    new Date(value)
  );
}

// timestamptz → "2026-12-25" (fecha en Chile) para inputs type="date"
export function toChileDateInput(value) {
  if (!value) return '';
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Santiago' }).format(new Date(value));
}

// Beneficios de una campaña en frases cortas para banners y tarjetas.
export function promotionPerks(promo) {
  const perks = [];
  if (promo.discount_percent && promo.discount_scope === 'all') {
    perks.push(`${promo.discount_percent}% de descuento en cafés y drip bags`);
  } else if (promo.discount_percent && promo.discount_scope === 'selected') {
    perks.push(`${promo.discount_percent}% de descuento en productos seleccionados`);
  }
  if (promo.free_shipping_min != null) {
    perks.push(promo.free_shipping_min > 0 ? `Despacho gratis sobre ${formatCLP(promo.free_shipping_min)}` : 'Despacho gratis');
  }
  return perks;
}

// Precio con descuento redondeado a la decena: $12.000 −10% → $10.800.
export function discountedPrice(price, percent) {
  if (!percent) return price;
  return Math.round((price * (100 - percent)) / 1000) * 10;
}

// Mejor descuento vigente para un producto (los packs no reciben el descuento general).
export function bestDiscountFor(product, promotions = []) {
  let best = null;
  for (const promo of promotions) {
    if (!promo.discount_percent) continue;
    const applies =
      (promo.discount_scope === 'all' && product.type !== 'pack') ||
      (promo.discount_scope === 'selected' && promo.product_ids?.includes(product.id));
    if (applies && (!best || promo.discount_percent > best.percent)) {
      best = {
        percent: promo.discount_percent,
        label: promo.badge_label || promo.name,
        color: promo.accent_color,
        promotionId: promo.id,
      };
    }
  }
  return best;
}

// Agrega el descuento al producto: variant.price pasa a ser el precio final
// y variant.list_price conserva el precio normal (para mostrarlo tachado).
export function applyPromotions(product, promotions = []) {
  const discount = bestDiscountFor(product, promotions);
  const exclusive = product.promotion_id ? promotions.find((p) => p.id === product.promotion_id) : null;
  return {
    ...product,
    discount,
    campaign: exclusive
      ? { label: exclusive.badge_label || exclusive.name, color: exclusive.accent_color, slug: exclusive.slug }
      : discount
        ? { label: discount.label, color: discount.color }
        : null,
    variants: product.variants.map((v) => ({
      ...v,
      list_price: v.price,
      price: discount ? discountedPrice(v.price, discount.percent) : v.price,
    })),
  };
}

// Monto mínimo para despacho gratis entre las campañas vigentes (o null).
export function freeShippingMin(promotions = []) {
  const mins = promotions.map((p) => p.free_shipping_min).filter((m) => m != null);
  return mins.length ? Math.min(...mins) : null;
}

// Estado de una campaña según sus fechas (para el panel).
export function promotionStatus(promo, now = new Date()) {
  if (!promo.active) return { label: 'Desactivada', className: 'bg-gray-100 text-gray-600 border-gray-200' };
  if (now < new Date(promo.starts_at)) return { label: 'Programada', className: 'bg-sky-50 text-sky-700 border-sky-200' };
  if (now > new Date(promo.ends_at)) return { label: 'Finalizada', className: 'bg-gray-100 text-gray-600 border-gray-200' };
  return { label: 'Activa ahora', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
}

export const PROMO_COLORS = [
  { value: '#B91C1C', label: 'Navidad' },
  { value: '#DB2777', label: 'San Valentín' },
  { value: '#EA580C', label: 'Halloween' },
  { value: '#1D4ED8', label: 'Fiestas Patrias' },
  { value: '#15803D', label: 'Primavera' },
  { value: '#0A1322', label: 'Pochi' },
];

export const PRODUCT_TYPE_LABELS = {
  cafe: 'Café',
  drip_bag: 'Drip bag',
  pack: 'Pack / regalo',
};
