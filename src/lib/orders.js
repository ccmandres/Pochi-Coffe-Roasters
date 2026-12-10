import 'server-only';
import { ORDER_STATUSES, PAID_STATUSES } from '@/lib/format';

const TZ = 'America/Santiago';
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// "2026-12-07" en hora de Chile → ISO con el offset correcto (−03/−04 según horario).
function chileOffset(dateStr) {
  const probe = new Date(`${dateStr}T12:00:00Z`);
  const part = new Intl.DateTimeFormat('en-US', { timeZone: TZ, timeZoneName: 'longOffset' })
    .formatToParts(probe)
    .find((p) => p.type === 'timeZoneName')?.value;
  const match = part?.match(/GMT([+-]\d{2}:\d{2})/);
  return match ? match[1] : '-03:00';
}

function dayStartISO(dateStr) {
  return `${dateStr}T00:00:00${chileOffset(dateStr)}`;
}

function dayEndISO(dateStr) {
  return `${dateStr}T23:59:59.999${chileOffset(dateStr)}`;
}

export function todayInChile() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date());
}

// Lee y sanea los filtros de la URL. Por defecto: mes en curso, todos los estados.
export function parseOrderFilters(searchParams = {}) {
  const today = todayInChile();
  const monthStart = `${today.slice(0, 7)}-01`;
  const from = DATE_RE.test(searchParams.desde ?? '') ? searchParams.desde : monthStart;
  const to = DATE_RE.test(searchParams.hasta ?? '') ? searchParams.hasta : today;
  const status = ORDER_STATUSES.some((s) => s.value === searchParams.estado) ? searchParams.estado : '';
  return { from, to, status };
}

export function filtersToQuery({ from, to, status }) {
  const params = new URLSearchParams({ desde: from, hasta: to });
  if (status) params.set('estado', status);
  return params.toString();
}

export async function fetchOrders(supabase, { from, to, status }) {
  let query = supabase
    .from('orders')
    .select('*, order_items (*)')
    .gte('created_at', dayStartISO(from))
    .lte('created_at', dayEndISO(to))
    .order('created_at', { ascending: false })
    .limit(5000);
  if (status) query = query.eq('status', status);

  const { data, error } = await query;
  if (error) throw new Error(`No se pudieron cargar los pedidos: ${error.message}`);
  return data;
}

// Métricas de ventas confirmadas (pago verificado).
export function computeStats(orders) {
  const paid = orders.filter((o) => PAID_STATUSES.includes(o.status));
  const revenue = paid.reduce((s, o) => s + o.total, 0);
  const productRevenue = paid.reduce((s, o) => s + o.subtotal, 0);
  const shipping = paid.reduce((s, o) => s + o.shipping_cost, 0);
  const discounts = paid.reduce((s, o) => s + (o.discount_total ?? 0), 0);
  const shippingDiscounts = paid.reduce((s, o) => s + (o.shipping_discount ?? 0), 0);

  let cost = 0;
  let itemsWithoutCost = 0;
  for (const o of paid) {
    for (const item of o.order_items) {
      if (item.unit_cost == null) itemsWithoutCost += 1;
      else cost += item.unit_cost * item.quantity;
    }
  }

  return {
    revenue,
    productRevenue,
    shipping,
    discounts,
    shippingDiscounts,
    cost,
    profit: productRevenue - cost,
    itemsWithoutCost,
    paidCount: paid.length,
    pendingCount: orders.filter((o) => o.status === 'pendiente_pago').length,
    pendingAmount: orders.filter((o) => o.status === 'pendiente_pago').reduce((s, o) => s + o.total, 0),
    averageTicket: paid.length ? Math.round(revenue / paid.length) : 0,
    totalCount: orders.length,
  };
}
