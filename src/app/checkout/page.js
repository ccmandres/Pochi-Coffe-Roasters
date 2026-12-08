import Header from '@/components/Header';
import CheckoutForm from '@/components/shop/CheckoutForm';
import { getSettings } from '@/lib/catalog';

export const metadata = { title: 'Checkout' };

export default async function CheckoutPage() {
  const settings = await getSettings();

  return (
    <main className="min-h-screen bg-pochi-cream font-sans">
      <Header />
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14">
        <h1 className="text-3xl md:text-4xl font-serif font-bold text-pochi-blue mb-8">Finalizar compra</h1>
        <CheckoutForm shippingCost={settings.shipping_cost} pickupAddress={settings.pickup_address} />
      </section>
    </main>
  );
}
