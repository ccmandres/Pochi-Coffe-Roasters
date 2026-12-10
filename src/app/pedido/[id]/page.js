import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { CheckCircle2, Gift, Landmark, MessageCircle, PackageCheck } from 'lucide-react';
import Header from '@/components/Header';
import CopyButton from '@/components/shop/CopyButton';
import { getSettings } from '@/lib/catalog';
import { createPublicClient } from '@/lib/supabase/public';
import {
  DELIVERY_LABELS,
  formatCLP,
  formatDate,
  formatOrderNumber,
  grindLabel,
  receiptWhatsappUrl,
  statusInfo,
} from '@/lib/format';

export const metadata = {
  title: 'Tu orden de compra',
  robots: { index: false, follow: false },
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function getOrder(id) {
  if (!UUID_RE.test(id)) return null;
  const supabase = createPublicClient();
  const { data, error } = await supabase.rpc('get_order_public', { p_order_id: id });
  if (error) throw new Error(error.message);
  return data;
}

async function OrderDetails({ params }) {
  const { id } = await params;
  const [order, settings] = await Promise.all([getOrder(id), getSettings()]);
  if (!order) notFound();

  const status = statusInfo(order.status);
  const pending = order.status === 'pendiente_pago';
  const bankRows = [
    ['Banco', settings.bank_name],
    ['Tipo de cuenta', settings.account_type],
    ['N.º de cuenta', settings.account_number],
    ['RUT', settings.rut],
    ['Titular', settings.holder],
    ['Correo', settings.transfer_email],
    ['Monto', formatCLP(order.total), String(order.total)],
  ].filter(([, v]) => v);

  return (
    <div className="space-y-8">
      {/* ENCABEZADO */}
      <div className="bg-white rounded-2xl border border-pochi-border p-6 md:p-8 flex flex-col md:flex-row md:items-center gap-6 justify-between">
        <div className="flex items-start gap-4">
          <CheckCircle2 className="w-10 h-10 text-emerald-600 shrink-0" />
          <div>
            <p className="text-sm text-pochi-gray">¡Gracias, {order.customer_name.split(' ')[0]}! Tu orden de compra es</p>
            <h1 className="text-3xl md:text-4xl font-serif font-bold text-pochi-blue">
              Pedido {formatOrderNumber(order.order_number)}
            </h1>
            <p className="text-xs text-pochi-gray mt-1">{formatDate(order.created_at)}</p>
          </div>
        </div>
        <span className={`self-start md:self-center text-sm font-semibold px-3 py-1.5 rounded-full border ${status.className}`}>
          {status.label}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* PASOS DE PAGO */}
        <div className="lg:col-span-7 space-y-6">
          {pending ? (
            <>
              <div className="bg-white rounded-2xl border border-pochi-border p-6 space-y-4">
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-pochi-orange text-white text-sm font-bold flex items-center justify-center">1</span>
                  <h2 className="text-lg font-serif font-bold text-pochi-blue flex items-center gap-2">
                    <Landmark className="w-5 h-5" /> Transfiere {formatCLP(order.total)}
                  </h2>
                </div>
                <dl className="divide-y divide-pochi-border rounded-xl border border-pochi-border">
                  {bankRows.map(([label, value, copyValue]) => (
                    <div key={label} className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
                      <dt className="text-pochi-gray">{label}</dt>
                      <dd className="flex items-center gap-3 text-right">
                        <span className="font-semibold text-pochi-dark">{value}</span>
                        <CopyButton value={copyValue ?? value} />
                      </dd>
                    </div>
                  ))}
                </dl>
                <p className="text-xs text-pochi-gray">
                  En el comentario de la transferencia indica <strong>{formatOrderNumber(order.order_number)}</strong>.
                </p>
              </div>

              <div className="bg-white rounded-2xl border border-pochi-border p-6 space-y-4">
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-pochi-orange text-white text-sm font-bold flex items-center justify-center">2</span>
                  <h2 className="text-lg font-serif font-bold text-pochi-blue">Envíanos el comprobante</h2>
                </div>
                <p className="text-sm text-pochi-gray">
                  Abre WhatsApp con el mensaje listo y adjunta la imagen o PDF del comprobante.
                </p>
                <a
                  href={receiptWhatsappUrl(order, settings)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-2 w-full sm:w-auto bg-[#25D366] hover:bg-[#1ebe5b] text-white font-semibold px-6 py-3.5 rounded-xl text-sm transition-colors shadow-sm"
                >
                  <MessageCircle className="w-5 h-5" />
                  Enviar comprobante por WhatsApp
                </a>
              </div>

              <div className="bg-white rounded-2xl border border-pochi-border p-6 flex items-start gap-3">
                <span className="w-8 h-8 rounded-full bg-pochi-orange text-white text-sm font-bold flex items-center justify-center shrink-0">3</span>
                <div>
                  <h2 className="text-lg font-serif font-bold text-pochi-blue flex items-center gap-2">
                    <PackageCheck className="w-5 h-5" /> Confirmamos y preparamos
                  </h2>
                  <p className="text-sm text-pochi-gray mt-1">
                    Verificamos la transferencia, confirmamos tu compra y tostamos/preparamos tu pedido.
                    Guarda este enlace para revisar el estado.
                  </p>
                </div>
              </div>
            </>
          ) : (
            <div className="bg-white rounded-2xl border border-pochi-border p-6">
              <h2 className="text-lg font-serif font-bold text-pochi-blue">Estado: {status.label}</h2>
              <p className="text-sm text-pochi-gray mt-1">
                {order.status === 'cancelado'
                  ? 'Este pedido fue cancelado. Si tienes dudas escríbenos por WhatsApp.'
                  : 'Recibimos tu pago. ¡Gracias por comprar en Pochi! Te avisaremos por WhatsApp cualquier novedad.'}
              </p>
            </div>
          )}
        </div>

        {/* RESUMEN */}
        <aside className="lg:col-span-5 bg-white rounded-2xl border border-pochi-border p-6 space-y-4">
          <h2 className="text-lg font-serif font-bold text-pochi-blue">Detalle del pedido</h2>
          <ul className="divide-y divide-pochi-border">
            {order.items.map((item, i) => (
              <li key={i} className="py-3 flex justify-between gap-4 text-sm">
                <span>
                  <span className="font-semibold text-pochi-dark">
                    {item.quantity} × {item.product_name}
                  </span>
                  <span className="block text-xs text-pochi-gray">
                    {item.variant_label}
                    {item.grind ? ` · ${grindLabel(item.grind, { short: true })}` : ''}
                  </span>
                  {item.discount_percent > 0 && (
                    <span className="block text-xs font-semibold text-emerald-700">
                      {item.promotion_name} −{item.discount_percent}%
                    </span>
                  )}
                </span>
                <span className="text-right whitespace-nowrap">
                  <span className="block font-semibold text-pochi-dark">{formatCLP(item.line_total)}</span>
                  {item.list_price > item.unit_price && (
                    <span className="block text-xs text-pochi-gray line-through">
                      {formatCLP(item.list_price * item.quantity)}
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ul>
          <dl className="space-y-2 text-sm border-t border-pochi-border pt-4">
            <div className="flex justify-between">
              <dt className="text-pochi-gray">Subtotal</dt>
              <dd>{formatCLP(order.subtotal)}</dd>
            </div>
            {order.discount_total > 0 && (
              <div className="flex justify-between text-emerald-700 font-medium">
                <dt>Ahorraste con la promoción</dt>
                <dd>−{formatCLP(order.discount_total)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-pochi-gray">
                {DELIVERY_LABELS[order.delivery_method]}
                {order.comuna ? ` (${order.comuna})` : ''}
              </dt>
              <dd>
                {order.shipping_cost ? (
                  formatCLP(order.shipping_cost)
                ) : order.shipping_discount > 0 ? (
                  <>
                    <span className="line-through text-pochi-gray mr-1">{formatCLP(order.shipping_discount)}</span>
                    <span className="text-emerald-700 font-semibold">Gratis</span>
                  </>
                ) : (
                  'Gratis'
                )}
              </dd>
            </div>
            <div className="flex justify-between text-base font-bold pt-2">
              <dt>Total</dt>
              <dd>{formatCLP(order.total)}</dd>
            </div>
          </dl>
          {order.is_gift && (
            <div className="rounded-xl bg-pochi-cream border border-pochi-border p-4 text-sm">
              <p className="flex items-center gap-2 font-semibold text-pochi-dark">
                <Gift className="w-4 h-4 text-pochi-orange" /> Pedido para regalo
              </p>
              {order.gift_message && <p className="text-pochi-gray mt-1 italic">“{order.gift_message}”</p>}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

export default function OrderPage({ params }) {
  return (
    <main className="min-h-screen bg-pochi-cream font-sans">
      <Header />
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14">
        <Suspense fallback={<div className="h-96 rounded-2xl bg-white/60 animate-pulse" />}>
          <OrderDetails params={params} />
        </Suspense>
      </section>
    </main>
  );
}
