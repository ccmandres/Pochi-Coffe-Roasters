import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { formatCLP, minPrice } from '@/lib/format';

export function CoffeeCard({ product }) {
  const from = minPrice(product.variants);
  const soldOut = product.variants.every((v) => v.stock <= 0);

  return (
    <div className="bg-white rounded-2xl p-4 md:p-5 shadow-xs border border-pochi-border flex flex-col justify-between hover:shadow-md transition-shadow group text-left">
      {/* IMAGEN DEL PRODUCTO */}
      <Link
        href={`/productos/${product.slug}`}
        className="relative w-full aspect-square rounded-xl bg-pochi-cream overflow-hidden mb-4 flex items-center justify-center p-4"
      >
        <img
          src={product.image_url}
          alt={`Café ${product.name} de ${product.origin}`}
          className="w-full h-full object-cover rounded-lg group-hover:scale-105 transition-transform duration-300"
        />
        {soldOut && (
          <span className="absolute top-3 left-3 bg-pochi-dark text-white text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-md">
            Agotado
          </span>
        )}
      </Link>

      {/* DETALLES DEL CAFÉ */}
      <div className="space-y-2 flex-grow">
        <span className="text-[10px] font-bold tracking-widest text-pochi-gray uppercase">
          {product.origin}
        </span>

        <h3 className="text-xl font-serif font-bold text-pochi-dark">{product.name}</h3>

        <p className="text-xs text-pochi-gray line-clamp-2">{product.tasting_notes}</p>

        {/* ETIQUETAS DE PROCESO Y VARIEDAD */}
        <div className="flex flex-wrap gap-2 pt-1 pb-3">
          {[product.process, product.variety].filter(Boolean).map((tag) => (
            <span
              key={tag}
              className="text-[11px] bg-pochi-cream text-pochi-dark px-2.5 py-1 rounded-md border border-gray-200"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>

      {/* PRECIO Y BOTÓN */}
      <div className="pt-3 border-t border-gray-100 mt-2 space-y-3">
        <div className="flex items-baseline gap-1">
          <span className="text-xs text-pochi-gray">Desde</span>
          <span className="text-lg font-bold text-pochi-dark">{formatCLP(from)}</span>
        </div>

        <Link
          href={`/productos/${product.slug}`}
          className="block text-center w-full bg-pochi-orange hover:bg-pochi-orange-hover text-white font-semibold py-2.5 px-4 rounded-xl text-sm transition-colors shadow-xs"
        >
          Ver producto
        </Link>
      </div>
    </div>
  );
}

export default function ProductCatalog({ products = [] }) {
  return (
    <section id="cafes" className="bg-pochi-cream py-16 md:py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* ENCABEZADO DE LA SECCIÓN */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 text-left">
          <div>
            <h2 className="text-3xl md:text-4xl font-serif font-bold text-pochi-blue">
              Nuestros cafés
            </h2>
            <p className="text-sm md:text-base text-pochi-gray mt-2">
              Orígenes únicos, tostados para resaltar lo mejor de cada taza. En grano o molido a tu medida.
            </p>
          </div>

          <Link
            href="/tienda?tipo=cafe"
            className="inline-flex items-center gap-1 text-sm font-semibold text-pochi-dark hover:text-pochi-orange transition-colors mt-4 md:mt-0"
          >
            Ver todos
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* GRID DE TARJETAS DE PRODUCTOS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8">
          {products.slice(0, 4).map((product) => (
            <CoffeeCard key={product.id} product={product} />
          ))}
        </div>

      </div>
    </section>
  );
}
