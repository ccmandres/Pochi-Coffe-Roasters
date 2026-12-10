import Link from 'next/link';
import { Plus } from 'lucide-react';
import { requireAdmin } from '@/lib/auth';
import { formatCLP } from '@/lib/format';
import { PRODUCT_TYPE_LABELS } from '@/lib/promotions';

export const metadata = { title: 'Productos' };

export default async function AdminProductsPage() {
  const { supabase } = await requireAdmin();
  const { data: products, error } = await supabase
    .from('products')
    .select(
      'id, name, type, origin, image_url, active, sort_order, promotions!products_promotion_id_fkey (name), ' +
        'product_variants (id, label, price, unit_cost, stock, active, sort_order)'
    )
    .order('sort_order');
  if (error) throw new Error(error.message);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-3xl font-serif font-bold text-pochi-blue">Productos</h1>
        <Link
          href="/admin/productos/nuevo"
          className="inline-flex items-center gap-2 bg-pochi-orange hover:bg-pochi-orange-hover text-white font-semibold px-5 py-2.5 rounded-xl text-sm"
        >
          <Plus className="w-4 h-4" /> Nuevo producto
        </Link>
      </div>

      <div className="bg-white rounded-2xl border border-pochi-border overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-pochi-cream text-left text-xs uppercase tracking-wider text-pochi-gray">
            <tr>
              <th className="px-4 py-3">Producto</th>
              <th className="px-4 py-3">Tipo</th>
              <th className="px-4 py-3">Formatos (precio · stock)</th>
              <th className="px-4 py-3">Estado</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-pochi-border">
            {products.map((p) => {
              const variants = [...p.product_variants].sort((a, b) => a.sort_order - b.sort_order);
              return (
                <tr key={p.id} className="hover:bg-pochi-cream/60">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {p.image_url && <img src={p.image_url} alt="" className="w-12 h-12 rounded-lg object-cover" />}
                      <div>
                        <p className="font-semibold text-pochi-dark">{p.name}</p>
                        {p.origin && <p className="text-xs text-pochi-gray">{p.origin}</p>}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-pochi-gray">
                    {PRODUCT_TYPE_LABELS[p.type] ?? p.type}
                    {p.promotions?.name && (
                      <span className="block text-[11px] font-semibold text-red-700">Solo {p.promotions.name}</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-2">
                      {variants.map((v) => (
                        <span
                          key={v.id}
                          className={`text-xs px-2 py-1 rounded-md border ${
                            !v.active
                              ? 'border-gray-200 text-gray-400 line-through'
                              : v.stock <= 0
                                ? 'border-red-200 bg-red-50 text-red-700'
                                : v.stock <= 5
                                  ? 'border-amber-200 bg-amber-50 text-amber-800'
                                  : 'border-pochi-border text-pochi-dark'
                          }`}
                        >
                          {v.label} · {formatCLP(v.price)} · {v.stock} u.{v.unit_cost == null ? ' · sin costo' : ''}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${
                        p.active ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-gray-100 text-gray-600 border-gray-200'
                      }`}
                    >
                      {p.active ? 'Visible' : 'Oculto'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link href={`/admin/productos/${p.id}`} className="text-xs font-semibold text-pochi-orange hover:text-pochi-orange-hover">
                      Editar
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
