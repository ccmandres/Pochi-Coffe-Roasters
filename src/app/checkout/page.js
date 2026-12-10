import Header from '@/components/Header';
import CheckoutForm from '@/components/shop/CheckoutForm';
import { getCurrentPromotions, getProducts, getSettings } from '@/lib/catalog';
import { freeShippingMin } from '@/lib/promotions';

export const metadata = { title: 'Checkout' };

export default async function CheckoutPage() {
  const [settings, products, promotions] = await Promise.all([getSettings(), getProducts(), getCurrentPromotions()]);

  // Precios vigentes (con promoción) por variante: el carrito guarda el precio del momento
  // en que se agregó, así el resumen se actualiza si una promoción empezó o terminó.
  const prices = {};
  for (const p of products) {
    for (const v of p.variants) {
      prices[v.id] = { price: v.price, listPrice: v.list_price, promo: p.discount?.label ?? null, stock: v.stock };
    }
  }

  return (
    <main className="min-h-screen bg-pochi-cream font-sans">
      <Header />
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14">
        <h1 className="text-3xl md:text-4xl font-serif font-bold text-pochi-blue mb-8">Finalizar compra</h1>
        <CheckoutForm
          shippingCost={settings.shipping_cost}
          pickupAddress={settings.pickup_address}
          prices={prices}
          freeShippingMin={freeShippingMin(promotions)}
          shippingNotice={promotions.find((p) => p.shipping_notice)?.shipping_notice ?? null}
        />
      </section>
    </main>
  );
}
