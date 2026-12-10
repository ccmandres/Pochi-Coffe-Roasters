import { Suspense } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Landmark, Truck } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ProductPurchase from '@/components/shop/ProductPurchase';
import ImageGallery from '@/components/ImageGallery';
import CampaignBadge from '@/components/promotions/CampaignBadge';
import { getProductBySlug, getProductSlugs } from '@/lib/catalog';

export async function generateStaticParams() {
  const slugs = await getProductSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: 'Producto no encontrado' };
  return {
    title: product.name,
    description: product.description ?? product.tasting_notes ?? undefined,
  };
}

async function ProductDetails({ params }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const isCoffee = product.type === 'cafe';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-start">
      <ImageGallery images={[product.image_url, ...(product.gallery ?? [])]} alt={product.name} className="lg:sticky lg:top-28">
        <CampaignBadge product={product} className="absolute top-4 left-4 text-xs!" />
      </ImageGallery>

      <div className="space-y-6">
        <div>
          {product.origin && (
            <span className="text-xs font-bold tracking-widest text-pochi-orange uppercase">{product.origin}</span>
          )}
          <h1 className="text-4xl md:text-5xl font-serif font-bold text-pochi-blue mt-1">{product.name}</h1>
          {product.tasting_notes && <p className="text-pochi-gray mt-2">{product.tasting_notes}</p>}
        </div>

        {isCoffee && (
          <dl className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
            {[
              ['Origen', product.origin],
              ['Proceso', product.process],
              ['Variedad', product.variety],
            ]
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <div key={k} className="bg-white rounded-xl border border-pochi-border px-4 py-3">
                  <dt className="text-[11px] uppercase tracking-wider text-pochi-gray">{k}</dt>
                  <dd className="font-semibold text-pochi-dark">{v}</dd>
                </div>
              ))}
          </dl>
        )}

        {product.description && <p className="text-sm text-pochi-dark leading-relaxed">{product.description}</p>}

        <ProductPurchase product={product} />

        <div className="border-t border-pochi-border pt-6 space-y-3 text-sm text-pochi-gray">
          <p className="flex items-start gap-3">
            <Landmark className="w-5 h-5 text-pochi-orange shrink-0" />
            Pago por transferencia bancaria. Al confirmar recibirás los datos y podrás enviarnos el comprobante por WhatsApp.
          </p>
          <p className="flex items-start gap-3">
            <Truck className="w-5 h-5 text-pochi-orange shrink-0" />
            Despacho a domicilio o retiro en nuestra tostaduría en Santiago.
          </p>
        </div>
      </div>
    </div>
  );
}

function ProductSkeleton() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 animate-pulse">
      <div className="rounded-2xl bg-white border border-pochi-border aspect-square" />
      <div className="space-y-4">
        <div className="h-4 w-24 bg-pochi-border rounded" />
        <div className="h-12 w-2/3 bg-pochi-border rounded" />
        <div className="h-4 w-1/2 bg-pochi-border rounded" />
        <div className="h-24 w-full bg-pochi-border rounded" />
      </div>
    </div>
  );
}

export default function ProductPage({ params }) {
  return (
    <main className="min-h-screen bg-pochi-cream font-sans">
      <Header />
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-16">
        <Link
          href="/tienda"
          className="inline-flex items-center gap-1 text-sm font-semibold text-pochi-dark hover:text-pochi-orange mb-8"
        >
          <ArrowLeft className="w-4 h-4" />
          Volver a la tienda
        </Link>
        <Suspense fallback={<ProductSkeleton />}>
          <ProductDetails params={params} />
        </Suspense>
      </section>
      <Footer />
    </main>
  );
}
