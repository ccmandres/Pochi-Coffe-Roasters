import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ExternalLink, Gift, MessageCircle } from 'lucide-react';
import { requireAdmin } from '@/lib/auth';
import { saveAdminNotes } from '@/app/admin/actions';
import OrderStatusActions from '@/components/admin/OrderStatusActions';
import {
  DELIVERY_LABELS,
  formatCLP,
  formatDate,
  formatOrderNumber,
  grindLabel,
  statusInfo,
  whatsappUrl,
} from '@/lib/format';

export const metadata = { title: 'Pedido' };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function AdminOrderPage({ params }) {
  const { supabase } = await requireAdmin();
  const { id } = await params;
  if (!UUID_RE.test(id)) notFound();

  const { data: order, error } = await supabase
    .from('orders')
    .select('*, order_items (*)')
    .eq('id', id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!order) notFound();

  const status = statusInfo(order.status);
  const firstName = order.customer_name.split(' ')[0];
  const itemsCost = order.order_items.reduce((s, i) => s + (i.unit_cost ?? 0) * i.quantity, 0);
  const missingCost = order.order_items.some((i) => i.unit_cost == null);

  return (
    <div className="space-y-6 max-w-5xl">
      <Link href="/admin" className="inline-flex items-center gap-1 text-sm font-semibold text-pochi-dark hover:text-pochi-orange">
        <ArrowLeft className="w-4 h-4" /> Volver a ventas
      </Link>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-serif font-bold text-pochi-blue">Pedido {formatOrderNumber(order.order_number)}</h1>
          <p className="text-sm text-pochi-gray">
            Creado el {formatDate(order.created_at)}
            {order.paid_at ? ` · Pagado el ${formatDate(order.paid_at)}` : ''}
          </p>
        </div>
        <span className={`self-start text-sm font-semibold px-3 py-1.5 rounded-full border ${status.className}`}>{status.label}</span>
      </div>

      {order.is_gift && (
        <section className="rounded-2xl border-2 border-pochi-orange bg-orange-50 p-5 flex items-start gap-3">
          <Gift className="w-6 h-6 text-pochi-orange shrink-0" />
          <div>
            <p className="font-semibold text-pochi-dark">Pedido para regalo: incluye tarjeta</p>
            {order.gift_message ? (
              <p className="text-pochi-dark mt-1 italic">“{order.gift_message}”</p>
            ) : (
              <p className="text-sm text-pochi-gray mt-1">Sin mensaje (tarjeta en blanco o solo con la firma de Pochi).</p>
            )}
          </div>
        </section>
      )}

      <section className="bg-white rounded-2xl border border-pochi-border p-6 space-y-3">
        <h2 className="font-serif font-bold text-lg text-pochi-blue">Acciones</h2>
        {order.status === 'pendiente_pago' && (
          <p className="text-sm text-pochi-gray">
            Verifica en tu banco que llegó una transferencia por <strong className="text-pochi-dark">{formatCLP(order.total)}</strong>{' '}
            y que coincide con el comprobante enviado por WhatsApp antes de confirmar.
          </p>
        )}
        <OrderStatusActions orderId={order.id} status={order.status} />
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white rounded-2xl border border-pochi-border p-6 space-y-3 text-sm">
          <h2 className="font-serif font-bold text-lg text-pochi-blue">Cliente</h2>
          <p className="font-semibold text-pochi-dark">{order.customer_name}</p>
          <p>
            <a href={`mailto:${order.email}`} className="text-pochi-blue hover:text-pochi-orange">{order.email}</a>
          </p>
          <p className="text-pochi-dark">{order.phone}</p>
          <a
            href={whatsappUrl(order.phone, `Hola ${firstName}! Te escribimos de Pochi Coffee Roasters por tu pedido ${formatOrderNumber(order.order_number)}.`)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 bg-[#25D366] hover:bg-[#1ebe5b] text-white font-semibold px-4 py-2 rounded-xl text-sm"
          >
            <MessageCircle className="w-4 h-4" /> Escribir por WhatsApp
          </a>
        </section>

        <section className="bg-white rounded-2xl border border-pochi-border p-6 space-y-2 text-sm">
          <h2 className="font-serif font-bold text-lg text-pochi-blue">Entrega</h2>
          <p className="font-semibold text-pochi-dark">{DELIVERY_LABELS[order.delivery_method]}</p>
          {order.address && <p className="text-pochi-dark">{order.address}</p>}
          {order.comuna && <p className="text-pochi-dark">{order.comuna}</p>}
          {order.notes && (
            <p className="mt-3 rounded-xl bg-pochi-cream border border-pochi-border p-3 text-pochi-dark">
              <span className="block text-xs text-pochi-gray mb-1">Notas del cliente</span>
              {order.notes}
            </p>
          )}
          <Link
            href={`/pedido/${order.id}`}
            target="_blank"
            className="inline-flex items-center gap-1 text-xs font-semibold text-pochi-orange hover:text-pochi-orange-hover pt-2"
          >
            Ver orden como la ve el cliente <ExternalLink className="w-3 h-3" />
          </Link>
        </section>
      </div>

      <section className="bg-white rounded-2xl border border-pochi-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-pochi-cream text-left text-xs uppercase tracking-wider text-pochi-gray">
              <tr>
                <th className="px-4 py-3">Producto</th>
                <th className="px-4 py-3">Formato</th>
                <th className="px-4 py-3">Molienda</th>
                <th className="px-4 py-3 text-right">Cant.</th>
                <th className="px-4 py-3 text-right">Precio</th>
                <th className="px-4 py-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-pochi-border">
              {order.order_items.map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-3 font-medium text-pochi-dark">
                    {item.product_name}
                    {item.promotion_name && (
                      <span className="block text-[11px] font-semibold text-red-700">
                        {item.promotion_name}
                        {item.discount_percent > 0 ? ` −${item.discount_percent}%` : ''}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">{item.variant_label}</td>
                  <td className="px-4 py-3">{item.grind ? grindLabel(item.grind) : '—'}</td>
                  <td className="px-4 py-3 text-right">{item.quantity}</td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    {formatCLP(item.unit_price)}
                    {item.list_price > item.unit_price && (
                      <span className="block text-xs text-pochi-gray line-through">{formatCLP(item.list_price)}</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold">{formatCLP(item.line_total)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="text-sm">
              <tr className="border-t border-pochi-border">
                <td colSpan={5} className="px-4 py-2 text-right text-pochi-gray">Subtotal</td>
                <td className="px-4 py-2 text-right">{formatCLP(order.subtotal)}</td>
              </tr>
              {order.discount_total > 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-2 text-right text-pochi-gray">Descuento promoción (ya aplicado)</td>
                  <td className="px-4 py-2 text-right text-red-700">−{formatCLP(order.discount_total)}</td>
                </tr>
              )}
              <tr>
                <td colSpan={5} className="px-4 py-2 text-right text-pochi-gray">
                  Envío{order.shipping_discount > 0 ? ` (gratis por promoción, normal ${formatCLP(order.shipping_discount)})` : ''}
                </td>
                <td className="px-4 py-2 text-right">{formatCLP(order.shipping_cost)}</td>
              </tr>
              <tr>
                <td colSpan={5} className="px-4 py-2 text-right font-bold">Total</td>
                <td className="px-4 py-2 text-right font-bold">{formatCLP(order.total)}</td>
              </tr>
              <tr>
                <td colSpan={5} className="px-4 py-2 text-right text-pochi-gray">
                  Ganancia estimada {missingCost ? '(faltan costos)' : ''}
                </td>
                <td className="px-4 py-2 text-right text-emerald-700 font-semibold">{formatCLP(order.subtotal - itemsCost)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      <section className="bg-white rounded-2xl border border-pochi-border p-6">
        <form action={saveAdminNotes} className="space-y-3">
          <input type="hidden" name="orderId" value={order.id} />
          <label className="block font-serif font-bold text-lg text-pochi-blue">
            Notas internas
            <textarea
              name="admin_notes"
              rows={3}
              defaultValue={order.admin_notes ?? ''}
              placeholder="Ej: n.º de seguimiento, hora de retiro, banco de origen…"
              className="mt-2 block w-full rounded-xl border border-pochi-border px-4 py-2.5 text-sm font-sans font-normal text-pochi-dark focus:outline-none focus:ring-2 focus:ring-pochi-orange"
            />
          </label>
          <button className="bg-pochi-blue hover:bg-pochi-dark text-white font-semibold px-5 py-2 rounded-xl text-sm">
            Guardar notas
          </button>
        </form>
      </section>
    </div>
  );
}
