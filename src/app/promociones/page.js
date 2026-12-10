import Link from 'next/link';
import { Gift, Percent } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import PromoBanner from '@/components/promotions/PromoBanner';
import { CoffeeCard } from '@/components/ProductCatalog';
import { DripBagCard } from '@/components/DripBags';
import { getCurrentPromotions, getProducts } from '@/lib/catalog';

export const metadata = {
  title: 'Promociones',
  description: 'Promociones de temporada, packs de regalo y descuentos en café de especialidad.',
};

function ProductGrid({ products }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8">
      {products.map((p) =>
        p.type === 'cafe' ? <CoffeeCard key={p.id} product={p} /> : <DripBagCard key={p.id} product={p} />
      )}
    </div>
  );
}

export default async function PromotionsPage() {
  const [promotions, products] = await Promise.all([getCurrentPromotions(), getProducts()]);

  return (
    <main className="min-h-screen bg-pochi-cream font-sans">
      <Header />

      {promotions.length === 0 ? (
        <section className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
          <Gift className="w-12 h-12 text-pochi-orange mx-auto" />
          <h1 className="text-3xl md:text-4xl font-serif font-bold text-pochi-blue">Promociones</h1>
          <p className="text-pochi-gray">
            En este momento no tenemos promociones activas. ¡Vuelve pronto: preparamos sorpresas para cada temporada!
          </p>
          <Link
            href="/tienda"
            className="inline-block bg-pochi-orange hover:bg-pochi-orange-hover text-white font-semibold px-6 py-3 rounded-full text-sm"
          >
            Ir a la tienda
          </Link>
        </section>
      ) : (
        promotions.map((promo, index) => {
          const packs = products.filter((p) => p.promotion_id === promo.id);
          const discounted = products.filter((p) => p.discount?.promotionId === promo.id && p.promotion_id !== promo.id);
          return (
            <div key={promo.id}>
              <PromoBanner promotion={promo} showCta={false} as={index === 0 ? 'h1' : 'h2'} />
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 space-y-14">
                {packs.length > 0 && (
                  <section>
                    <h2 className="flex items-center gap-2 text-2xl md:text-3xl font-serif font-bold text-pochi-blue mb-6">
                      <Gift className="w-6 h-6" style={{ color: promo.accent_color }} />
                      Packs de regalo
                    </h2>
                    <ProductGrid products={packs} />
                  </section>
                )}
                {discounted.length > 0 && (
                  <section>
                    <h2 className="flex items-center gap-2 text-2xl md:text-3xl font-serif font-bold text-pochi-blue mb-6">
                      <Percent className="w-6 h-6" style={{ color: promo.accent_color }} />
                      Con {promo.discount_percent}% de descuento
                    </h2>
                    <ProductGrid products={discounted} />
                  </section>
                )}
                {packs.length === 0 && discounted.length === 0 && (
                  <p className="text-pochi-gray">
                    Aprovecha esta promoción en toda la{' '}
                    <Link href="/tienda" className="font-semibold text-pochi-orange hover:underline">
                      tienda
                    </Link>
                    .
                  </p>
                )}
              </div>
            </div>
          );
        })
      )}

      <Footer />
    </main>
  );
}
