import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ExternalLink, Plus } from 'lucide-react';
import { requireAdmin } from '@/lib/auth';
import PromotionForm from '@/components/admin/PromotionForm';

export const metadata = { title: 'Editar promoción' };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function EditPromotionPage({ params, searchParams }) {
  const { supabase } = await requireAdmin();
  const { id } = await params;
  const { guardado } = await searchParams;

  const { data: products, error: productsError } = await supabase
    .from('products')
    .select('id, name, type, promotion_id')
    .order('sort_order');
  if (productsError) throw new Error(productsError.message);

  let promotion = null;
  if (id !== 'nueva') {
    if (!UUID_RE.test(id)) notFound();
    const { data, error } = await supabase
      .from('promotions')
      .select('*, promotion_products (product_id)')
      .eq('id', id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) notFound();
    const { promotion_products, ...rest } = data;
    promotion = { ...rest, product_ids: promotion_products.map((pp) => pp.product_id) };
  }

  const packs = promotion ? products.filter((p) => p.promotion_id === promotion.id) : [];

  return (
    <div className="space-y-6 max-w-4xl">
      <Link href="/admin/promociones" className="inline-flex items-center gap-1 text-sm font-semibold text-pochi-dark hover:text-pochi-orange">
        <ArrowLeft className="w-4 h-4" /> Volver a promociones
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-serif font-bold text-pochi-blue">{promotion ? promotion.name : 'Nueva promoción'}</h1>
        {promotion && (
          <Link
            href="/promociones"
            target="_blank"
            className="inline-flex items-center gap-1 text-sm font-semibold text-pochi-orange hover:text-pochi-orange-hover"
          >
            Ver página de promociones <ExternalLink className="w-4 h-4" />
          </Link>
        )}
      </div>

      <PromotionForm
        key={promotion ? `${promotion.id}-${promotion.updated_at}` : 'nueva'}
        promotion={promotion}
        products={products}
        saved={guardado === '1'}
      />

      {promotion && (
        <section className="bg-white rounded-2xl border border-pochi-border p-6 space-y-3">
          <h2 className="font-serif font-bold text-lg text-pochi-blue">Packs exclusivos de esta campaña</h2>
          <p className="text-xs text-pochi-gray">
            Se crean en Productos con tipo “Pack / regalo” y “Exclusivo de campaña: {promotion.name}”. Solo se ven y se
            venden mientras la promoción está vigente.
          </p>
          {packs.length > 0 ? (
            <ul className="space-y-1 text-sm">
              {packs.map((p) => (
                <li key={p.id}>
                  <Link href={`/admin/productos/${p.id}`} className="font-semibold text-pochi-blue hover:text-pochi-orange">
                    {p.name}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-pochi-gray">Esta campaña aún no tiene packs.</p>
          )}
          <Link
            href="/admin/productos/nuevo"
            className="inline-flex items-center gap-1 text-sm font-semibold text-pochi-orange hover:text-pochi-orange-hover"
          >
            <Plus className="w-4 h-4" /> Crear un pack
          </Link>
        </section>
      )}
    </div>
  );
}
