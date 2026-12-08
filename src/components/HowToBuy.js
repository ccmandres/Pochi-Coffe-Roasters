import { ShoppingBag, Landmark, MessageCircle, PackageCheck } from 'lucide-react';
import { formatCLP } from '@/lib/format';

const STEPS = [
  {
    icon: ShoppingBag,
    title: 'Arma tu pedido',
    text: 'Elige tu café en grano o molido a tu medida, o una caja de drip bags.',
  },
  {
    icon: Landmark,
    title: 'Transfiere',
    text: 'Al confirmar recibes tu orden de compra con nuestros datos bancarios.',
  },
  {
    icon: MessageCircle,
    title: 'Envía el comprobante',
    text: 'Mándanos el comprobante por WhatsApp con un solo clic desde tu orden.',
  },
  {
    icon: PackageCheck,
    title: 'Tostamos y enviamos',
    text: 'Verificamos el pago, preparamos tu pedido y lo despachamos o lo retiras.',
  },
];

export default function HowToBuy({ settings }) {
  return (
    <section id="como-comprar" className="bg-white py-16 md:py-20 border-t border-pochi-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <span className="text-xs font-semibold uppercase tracking-widest text-pochi-orange">
          Formas de pago y despacho
        </span>
        <h2 className="text-3xl md:text-4xl font-serif font-bold text-pochi-blue mt-1">¿Cómo comprar?</h2>
        <p className="text-sm md:text-base text-pochi-gray mt-2 max-w-2xl">
          Por ahora aceptamos <strong className="text-pochi-dark">solo transferencia bancaria</strong>.
          Despacho a domicilio por {formatCLP(settings.shipping_cost)} o retiro sin costo.
        </p>

        <ol className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {STEPS.map((step, i) => (
            <li key={step.title} className="bg-pochi-cream rounded-2xl border border-pochi-border p-6">
              <div className="flex items-center gap-3">
                <span className="w-8 h-8 rounded-full bg-pochi-orange text-white text-sm font-bold flex items-center justify-center">
                  {i + 1}
                </span>
                <step.icon className="w-6 h-6 text-pochi-blue stroke-[1.5]" />
              </div>
              <h3 className="mt-4 font-serif font-bold text-lg text-pochi-dark">{step.title}</h3>
              <p className="mt-1 text-sm text-pochi-gray">{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
