import { Suspense } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { CoffeeCard } from '@/components/ProductCatalog';
import { DripBagCard } from '@/components/DripBags';
import { getProducts } from '@/lib/catalog';

export const metadata = {
  title: 'Tienda',
  description: 'Cafés de especialidad en grano o molido y drip bags.',
};

const FILTERS = [
  { value: '', label: 'Todo' },
  { value: 'cafe', label: 'Cafés' },
  { value: 'drip_bag', label: 'Drip Bags' },
];

async function Catalog({ searchParams }) {
  const { tipo } = await searchParams;
  const type = FILTERS.some((f) => f.value === tipo) ? tipo : '';
  const products = await getProducts();
  const coffees = products.filter((p) => p.type === 'cafe');
  const drips = products.filter((p) => p.type === 'drip_bag');
  const packs = products.filter((p) => p.type === 'pack');

  return (
    <>
      <div className="flex gap-2 mb-10">
        {FILTERS.map((f) => (
          <Link
            key={f.value}
            href={f.value ? `/tienda?tipo=${f.value}` : '/tienda'}
            className={`px-4 py-2 rounded-full text-sm font-semibold border transition-colors ${
              type === f.value
                ? 'bg-pochi-blue text-white border-pochi-blue'
                : 'bg-white text-pochi-dark border-pochi-border hover:border-pochi-blue'
            }`}
          >
            {f.label}
          </Link>
        ))}
      </div>

      {packs.length > 0 && !type && (
        <section className="mb-14">
          <h2 className="text-2xl font-serif font-bold text-pochi-blue mb-6">Packs y regalos de temporada</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8">
            {packs.map((p) => (
              <DripBagCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {type !== 'drip_bag' && (
        <section className="mb-14">
          <h2 className="text-2xl font-serif font-bold text-pochi-blue mb-6">Cafés</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8">
            {coffees.map((p) => (
              <CoffeeCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {type !== 'cafe' && (
        <section>
          <h2 className="text-2xl font-serif font-bold text-pochi-blue mb-6">Drip Bags</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8">
            {drips.map((p) => (
              <DripBagCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}

export default function TiendaPage({ searchParams }) {
  return (
    <main className="min-h-screen bg-pochi-cream font-sans">
      <Header />
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
        <h1 className="text-4xl md:text-5xl font-serif font-bold text-pochi-blue">Tienda</h1>
        <p className="text-pochi-gray mt-2 mb-8">
          Café de especialidad tostado en pequeños lotes. Elige formato y molienda en cada producto.
        </p>
        <Suspense fallback={<div className="h-96 rounded-2xl bg-white/60 animate-pulse" />}>
          <Catalog searchParams={searchParams} />
        </Suspense>
      </section>
      <Footer />
    </main>
  );
}
