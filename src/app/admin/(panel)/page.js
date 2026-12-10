import Link from 'next/link';
import { Download, Gift, MessageCircle } from 'lucide-react';
import { requireAdmin } from '@/lib/auth';
import { computeStats, fetchOrders, filtersToQuery, parseOrderFilters } from '@/lib/orders';
import {
  DELIVERY_LABELS,
  ORDER_STATUSES,
  formatCLP,
  formatDate,
  formatOrderNumber,
  statusInfo,
  whatsappUrl,
} from '@/lib/format';

export const metadata = { title: 'Ventas' };

function Kpi({ label, value, hint }) {
  return (
    <div className="bg-white rounded-2xl border border-pochi-border p-5">
      <p className="text-xs uppercase tracking-wider text-pochi-gray font-semibold">{label}</p>
      <p className="text-2xl font-bold text-pochi-dark mt-2">{value}</p>
      {hint && <p className="text-xs text-pochi-gray mt-1">{hint}</p>}
    </div>
  );
}

const inputClass =
  'block rounded-xl border border-pochi-border bg-white px-3 py-2 text-sm text-pochi-dark focus:outline-none focus:ring-2 focus:ring-pochi-orange';

export default async function SalesPage({ searchParams }) {
  const { supabase } = await requireAdmin();
  const filters = parseOrderFilters(await searchParams);
  const orders = await fetchOrders(supabase, filters);
  const stats = computeStats(orders);

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-serif font-bold text-pochi-blue">Ventas</h1>
          <p className="text-sm text-pochi-gray mt-1">
            Del {formatDate(`${filters.from}T12:00:00`, { withTime: false })} al{' '}
            {formatDate(`${filters.to}T12:00:00`, { withTime: false })}
          </p>
        </div>
        <a
          href={`/admin/exportar?${filtersToQuery(filters)}`}
          className="inline-flex items-center gap-2 bg-pochi-blue hover:bg-pochi-dark text-white font-semibold px-5 py-2.5 rounded-xl text-sm"
        >
          <Download className="w-4 h-4" />
          Exportar a Excel
        </a>
      </div>

      {/* FILTROS */}
      <form className="bg-white rounded-2xl border border-pochi-border p-4 flex flex-wrap items-end gap-4">
        <label className="text-xs font-semibold text-pochi-gray">
          Desde
          <input type="date" name="desde" defaultValue={filters.from} className={inputClass} />
        </label>
        <label className="text-xs font-semibold text-pochi-gray">
          Hasta
          <input type="date" name="hasta" defaultValue={filters.to} className={inputClass} />
        </label>
        <label className="text-xs font-semibold text-pochi-gray">
          Estado
          <select name="estado" defaultValue={filters.status} className={inputClass}>
            <option value="">Todos</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
        <button className="bg-pochi-orange hover:bg-pochi-orange-hover text-white font-semibold px-5 py-2 rounded-xl text-sm">
          Filtrar
        </button>
        <Link href="/admin" className="text-sm text-pochi-gray hover:text-pochi-orange py-2">
          Mes actual
        </Link>
      </form>

      {/* KPIs */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <Kpi
          label="Ventas confirmadas"
          value={formatCLP(stats.revenue)}
          hint={`${stats.paidCount} pedidos pagados${stats.discounts ? ` · ${formatCLP(stats.discounts)} en descuentos` : ''}`}
        />
        <Kpi
          label="Ganancia estimada"
          value={formatCLP(stats.profit)}
          hint={
            stats.itemsWithoutCost
              ? `${stats.itemsWithoutCost} ítems sin costo cargado`
              : `Costo de productos ${formatCLP(stats.cost)}`
          }
        />
        <Kpi
          label="Pendientes de pago"
          value={stats.pendingCount}
          hint={`${formatCLP(stats.pendingAmount)} por verificar`}
        />
        <Kpi label="Ticket promedio" value={formatCLP(stats.averageTicket)} hint={`Envíos: ${formatCLP(stats.shipping)}`} />
      </div>

      {/* TABLA */}
      <div className="bg-white rounded-2xl border border-pochi-border overflow-hidden">
        {orders.length === 0 ? (
          <p className="p-10 text-center text-sm text-pochi-gray">No hay pedidos en este período.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-pochi-cream text-left text-xs uppercase tracking-wider text-pochi-gray">
                <tr>
                  <th className="px-4 py-3">Pedido</th>
                  <th className="px-4 py-3">Fecha</th>
                  <th className="px-4 py-3">Cliente</th>
                  <th className="px-4 py-3">Entrega</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-pochi-border">
                {orders.map((o) => {
                  const status = statusInfo(o.status);
                  return (
                    <tr key={o.id} className="hover:bg-pochi-cream/60">
                      <td className="px-4 py-3 font-semibold">
                        <Link href={`/admin/pedidos/${o.id}`} className="text-pochi-blue hover:text-pochi-orange">
                          {formatOrderNumber(o.order_number)}
                        </Link>
                        <span className="flex flex-wrap gap-1 mt-1">
                          {o.is_gift && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-pochi-orange" title="Pedido para regalo">
                              <Gift className="w-3 h-3" /> Regalo
                            </span>
                          )}
                          {o.promotion_names?.map((name) => (
                            <span key={name} className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-red-50 text-red-700 border border-red-100">
                              {name}
                            </span>
                          ))}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-pochi-gray">{formatDate(o.created_at)}</td>
                      <td className="px-4 py-3">
                        <span className="block font-medium text-pochi-dark">{o.customer_name}</span>
                        <span className="text-xs text-pochi-gray">{o.phone}</span>
                      </td>
                      <td className="px-4 py-3 text-pochi-gray whitespace-nowrap">
                        {DELIVERY_LABELS[o.delivery_method]}
                        {o.comuna ? ` · ${o.comuna}` : ''}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold whitespace-nowrap">{formatCLP(o.total)}</td>
                      <td className="px-4 py-3">
                        <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border whitespace-nowrap ${status.className}`}>
                          {status.label}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3 justify-end">
                          <a
                            href={whatsappUrl(o.phone, `Hola ${o.customer_name.split(' ')[0]}! Te escribimos de Pochi Coffee Roasters por tu pedido ${formatOrderNumber(o.order_number)}.`)}
                            target="_blank"
                            rel="noreferrer"
                            aria-label="Escribir al cliente por WhatsApp"
                            className="text-[#25D366] hover:opacity-80"
                          >
                            <MessageCircle className="w-5 h-5" />
                          </a>
                          <Link
                            href={`/admin/pedidos/${o.id}`}
                            className="text-xs font-semibold text-pochi-orange hover:text-pochi-orange-hover whitespace-nowrap"
                          >
                            Ver detalle
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
