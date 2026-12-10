import Link from 'next/link';
import { connection } from 'next/server';
import { Plus } from 'lucide-react';
import { requireAdmin } from '@/lib/auth';
import { PAID_STATUSES, formatCLP, formatDate } from '@/lib/format';
import { promotionPerks, promotionStatus } from '@/lib/promotions';

export const metadata = { title: 'Promociones' };

export default async function AdminPromotionsPage() {
  const { supabase } = await requireAdmin();
  await connection();
  const now = new Date();

  const [{ data: promotions, error }, { data: items, error: itemsError }] = await Promise.all([
    supabase
      .from('promotions')
      .select('*, products!products_promotion_id_fkey (id, name)')
      .order('starts_at', { ascending: false }),
    // Ventas confirmadas atribuidas a cada campaña
    supabase
      .from('order_items')
      .select('promotion_id, order_id, quantity, line_total, list_price, unit_price, orders!inner (status)')
      .not('promotion_id', 'is', null)
      .in('orders.status', PAID_STATUSES),
  ]);
  if (error) throw new Error(error.message);
  if (itemsError) throw new Error(itemsError.message);

  const sales = new Map();
  for (const i of items) {
    const s = sales.get(i.promotion_id) ?? { orders: new Set(), revenue: 0, discount: 0, units: 0 };
    s.orders.add(i.order_id);
    s.revenue += i.line_total;
    s.units += i.quantity;
    s.discount += ((i.list_price ?? i.unit_price) - i.unit_price) * i.quantity;
    sales.set(i.promotion_id, s);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-serif font-bold text-pochi-blue">Promociones</h1>
          <p className="text-sm text-pochi-gray mt-1">
            Campañas de temporada: se activan y desactivan solas según sus fechas.
          </p>
        </div>
        <Link
          href="/admin/promociones/nueva"
          className="inline-flex items-center gap-2 bg-pochi-orange hover:bg-pochi-orange-hover text-white font-semibold px-5 py-2.5 rounded-xl text-sm shrink-0"
        >
          <Plus className="w-4 h-4" /> Nueva promoción
        </Link>
      </div>

      {promotions.length === 0 ? (
        <p className="bg-white rounded-2xl border border-pochi-border p-10 text-center text-sm text-pochi-gray">
          Aún no hay promociones. Crea la primera (ej. San Valentín, Día del Padre, Halloween…).
        </p>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {promotions.map((promo) => {
            const status = promotionStatus(promo, now);
            const perks = promotionPerks(promo);
            const s = sales.get(promo.id);
            return (
              <article key={promo.id} className="bg-white rounded-2xl border border-pochi-border overflow-hidden">
                <div className="h-2" style={{ backgroundColor: promo.accent_color }} />
                <div className="p-5 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="font-serif font-bold text-xl text-pochi-dark">{promo.name}</h2>
                      <p className="text-xs text-pochi-gray">
                        {formatDate(promo.starts_at, { withTime: false })} al {formatDate(promo.ends_at, { withTime: false })}
                      </p>
                    </div>
                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border whitespace-nowrap ${status.className}`}>
                      {status.label}
                    </span>
                  </div>

                  <ul className="flex flex-wrap gap-2 text-xs">
                    {perks.map((perk) => (
                      <li key={perk} className="px-2 py-1 rounded-md bg-pochi-cream border border-pochi-border text-pochi-dark">
                        {perk}
                      </li>
                    ))}
                    {promo.products?.map((p) => (
                      <li key={p.id} className="px-2 py-1 rounded-md bg-red-50 border border-red-100 text-red-700">
                        Pack: {p.name}
                      </li>
                    ))}
                    {perks.length === 0 && !promo.products?.length && (
                      <li className="text-pochi-gray">Solo banner (sin descuento, pack ni envío gratis)</li>
                    )}
                  </ul>

                  <dl className="grid grid-cols-3 gap-2 text-center border-t border-pochi-border pt-4">
                    <div>
                      <dt className="text-[11px] uppercase tracking-wider text-pochi-gray">Pedidos</dt>
                      <dd className="font-bold text-pochi-dark">{s?.orders.size ?? 0}</dd>
                    </div>
                    <div>
                      <dt className="text-[11px] uppercase tracking-wider text-pochi-gray">Ventas</dt>
                      <dd className="font-bold text-pochi-dark">{formatCLP(s?.revenue ?? 0)}</dd>
                    </div>
                    <div>
                      <dt className="text-[11px] uppercase tracking-wider text-pochi-gray">Descuento dado</dt>
                      <dd className="font-bold text-pochi-dark">{formatCLP(s?.discount ?? 0)}</dd>
                    </div>
                  </dl>

                  <div className="flex justify-end">
                    <Link
                      href={`/admin/promociones/${promo.id}`}
                      className="text-xs font-semibold text-pochi-orange hover:text-pochi-orange-hover"
                    >
                      Editar
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
      <p className="text-xs text-pochi-gray">Ventas: solo pedidos con pago confirmado que incluyen productos de la campaña.</p>
    </div>
  );
}
