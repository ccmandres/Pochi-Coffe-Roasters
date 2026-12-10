import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { requireAdmin } from '@/lib/auth';
import ProductForm from '@/components/admin/ProductForm';

export const metadata = { title: 'Editar producto' };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function EditProductPage({ params, searchParams }) {
  const { supabase } = await requireAdmin();
  const { id } = await params;
  const { guardado } = await searchParams;

  const { data: promotions } = await supabase
    .from('promotions')
    .select('id, name, ends_at')
    .order('starts_at', { ascending: false });

  let product = null;
  if (id !== 'nuevo') {
    if (!UUID_RE.test(id)) notFound();
    const { data, error } = await supabase
      .from('products')
      .select('*, product_variants (id, label, price, unit_cost, stock, active, sort_order)')
      .eq('id', id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) notFound();
    const { product_variants, ...rest } = data;
    product = { ...rest, variants: [...product_variants].sort((a, b) => a.sort_order - b.sort_order) };
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <Link href="/admin/productos" className="inline-flex items-center gap-1 text-sm font-semibold text-pochi-dark hover:text-pochi-orange">
        <ArrowLeft className="w-4 h-4" /> Volver a productos
      </Link>
      <h1 className="text-3xl font-serif font-bold text-pochi-blue">{product ? product.name : 'Nuevo producto'}</h1>
      <ProductForm
        key={product ? `${product.id}-${product.updated_at}` : 'nuevo'}
        product={product}
        saved={guardado === '1'}
        promotions={promotions ?? []}
      />
    </div>
  );
}
