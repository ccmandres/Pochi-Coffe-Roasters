// Utilidades compartidas entre cliente y servidor.

const clp = new Intl.NumberFormat('es-CL', {
  style: 'currency',
  currency: 'CLP',
  maximumFractionDigits: 0,
});

export function formatCLP(value) {
  return clp.format(Number(value) || 0);
}

export const GRIND_OPTIONS = [
  { value: 'grano', label: 'En grano', short: 'Grano' },
  { value: 'v60', label: 'Molido para V60 / filtro', short: 'Molido V60' },
  { value: 'prensa', label: 'Molido para prensa francesa', short: 'Molido prensa' },
  { value: 'italiana', label: 'Molido para cafetera italiana', short: 'Molido italiana' },
  { value: 'espresso', label: 'Molido para espresso', short: 'Molido espresso' },
];

export function grindLabel(value, { short = false } = {}) {
  if (!value) return '';
  const option = GRIND_OPTIONS.find((g) => g.value === value);
  if (!option) return value;
  return short ? option.short : option.label;
}

export const ORDER_STATUSES = [
  { value: 'pendiente_pago', label: 'Pendiente de pago', className: 'bg-amber-100 text-amber-800 border-amber-200' },
  { value: 'pagado', label: 'Pagado', className: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  { value: 'en_preparacion', label: 'En preparación', className: 'bg-sky-100 text-sky-800 border-sky-200' },
  { value: 'enviado', label: 'Enviado', className: 'bg-indigo-100 text-indigo-800 border-indigo-200' },
  { value: 'entregado', label: 'Entregado', className: 'bg-gray-100 text-gray-700 border-gray-200' },
  { value: 'cancelado', label: 'Cancelado', className: 'bg-red-100 text-red-700 border-red-200' },
];

// Estados que cuentan como venta confirmada (pago verificado).
export const PAID_STATUSES = ['pagado', 'en_preparacion', 'enviado', 'entregado'];

export function statusInfo(value) {
  return ORDER_STATUSES.find((s) => s.value === value) ?? { value, label: value, className: '' };
}

export const DELIVERY_LABELS = {
  despacho: 'Despacho a domicilio',
  retiro: 'Retiro en tostaduría',
};

export function formatOrderNumber(n) {
  return `#${n}`;
}

export function formatDate(value, { withTime = true } = {}) {
  if (!value) return '';
  return new Intl.DateTimeFormat('es-CL', {
    timeZone: 'America/Santiago',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  }).format(new Date(value));
}

export function onlyDigits(value) {
  return String(value ?? '').replace(/\D/g, '');
}

// Normaliza celulares chilenos escritos sin código de país (9 1234 5678 → 56912345678).
export function normalizeChileanPhone(number) {
  const digits = onlyDigits(number);
  if (digits.length === 9 && digits.startsWith('9')) return `56${digits}`;
  if (digits.length === 8) return `569${digits}`;
  return digits;
}

export function whatsappUrl(number, text) {
  const base = `https://wa.me/${normalizeChileanPhone(number)}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

// Link para que el cliente envíe el comprobante al encargado.
export function receiptWhatsappUrl(order, settings) {
  const text =
    `¡Hola Pochi! ☕ Envío el comprobante de transferencia del pedido ${formatOrderNumber(order.order_number)}` +
    ` a nombre de ${order.customer_name}, por un total de ${formatCLP(order.total)}.`;
  return whatsappUrl(settings.whatsapp_number, text);
}

export function minPrice(variants = []) {
  const prices = variants.filter((v) => v.active !== false).map((v) => v.price);
  return prices.length ? Math.min(...prices) : null;
}
