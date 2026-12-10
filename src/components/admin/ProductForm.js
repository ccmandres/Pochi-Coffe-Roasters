'use client';

import { useActionState, useState } from 'react';
import { Loader2, Plus, Trash2, Undo2 } from 'lucide-react';
import { saveProduct } from '@/app/admin/actions';
import ImageField from '@/components/admin/ImageField';

const inputClass =
  'mt-1 block w-full rounded-xl border border-pochi-border bg-white px-3 py-2 text-sm text-pochi-dark focus:outline-none focus:ring-2 focus:ring-pochi-orange';
const cellInput =
  'w-full rounded-lg border border-pochi-border bg-white px-2 py-1.5 text-sm text-pochi-dark focus:outline-none focus:ring-2 focus:ring-pochi-orange';

let tempId = 0;

export default function ProductForm({ product, saved, promotions = [] }) {
  const [state, formAction, pending] = useActionState(saveProduct, saved ? { ok: true, message: 'Producto guardado.' } : null);
  const [type, setType] = useState(product?.type ?? 'cafe');
  const [uploading, setUploading] = useState(false);
  const [variants, setVariants] = useState(
    product?.variants?.length
      ? product.variants.map((v) => ({ ...v, unit_cost: v.unit_cost ?? '', _key: v.id }))
      : [{ _key: `new-${tempId++}`, label: '250g', price: '', unit_cost: '', stock: '', active: true }]
  );

  function updateVariant(key, field, value) {
    setVariants((vs) => vs.map((v) => (v._key === key ? { ...v, [field]: value } : v)));
  }

  function addVariant() {
    setVariants((vs) => [...vs, { _key: `new-${tempId++}`, label: '', price: '', unit_cost: '', stock: '', active: true }]);
  }

  function toggleDelete(key) {
    setVariants((vs) =>
      vs
        .map((v) => (v._key === key ? { ...v, _delete: !v._delete } : v))
        .filter((v) => v.id || !v._delete)
    );
  }

  return (
    <form action={formAction} className="space-y-6">
      <input type="hidden" name="id" value={product?.id ?? ''} />
      <input
        type="hidden"
        name="variants"
        value={JSON.stringify(variants.map(({ _key, ...v }) => v))}
      />

      <section className="bg-white rounded-2xl border border-pochi-border p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
        <label className="block text-sm font-medium text-pochi-dark">
          Nombre
          <input name="name" required defaultValue={product?.name} className={inputClass} />
        </label>
        <label className="block text-sm font-medium text-pochi-dark">
          Tipo
          <select name="type" value={type} onChange={(e) => setType(e.target.value)} className={inputClass}>
            <option value="cafe">Café (grano o molido)</option>
            <option value="drip_bag">Drip bags</option>
            <option value="pack">Pack / regalo</option>
          </select>
        </label>
        <label className="block text-sm font-medium text-pochi-dark">
          Exclusivo de campaña
          <select name="promotion_id" defaultValue={product?.promotion_id ?? ''} className={inputClass}>
            <option value="">No: se vende todo el año</option>
            {promotions.map((p) => (
              <option key={p.id} value={p.id}>
                Sí: solo durante {p.name}
              </option>
            ))}
          </select>
          <span className="block text-xs font-normal text-pochi-gray mt-1">
            Ideal para packs de temporada: aparece y se puede comprar solo mientras la promoción está vigente.
          </span>
        </label>
        {type === 'cafe' && (
          <>
            <label className="block text-sm font-medium text-pochi-dark">
              Origen
              <input name="origin" defaultValue={product?.origin ?? ''} placeholder="Colombia" className={inputClass} />
            </label>
            <label className="block text-sm font-medium text-pochi-dark">
              Proceso
              <input name="process" defaultValue={product?.process ?? ''} placeholder="Lavado" className={inputClass} />
            </label>
            <label className="block text-sm font-medium text-pochi-dark">
              Variedad
              <input name="variety" defaultValue={product?.variety ?? ''} placeholder="Caturra" className={inputClass} />
            </label>
          </>
        )}
        <label className="block text-sm font-medium text-pochi-dark">
          {type === 'cafe' ? 'Notas de cata' : 'Subtítulo'}
          <input
            name="tasting_notes"
            defaultValue={product?.tasting_notes ?? ''}
            placeholder={type === 'cafe' ? 'Chocolate, caramelo, nueces' : '5 sobres de 10g'}
            className={inputClass}
          />
        </label>
        <label className="block text-sm font-medium text-pochi-dark md:col-span-2">
          Descripción
          <textarea name="description" rows={3} defaultValue={product?.description ?? ''} className={inputClass} />
        </label>
        <label className="block text-sm font-medium text-pochi-dark">
          Slug (URL)
          <input name="slug" defaultValue={product?.slug ?? ''} placeholder="se genera desde el nombre" className={inputClass} />
        </label>
        <label className="block text-sm font-medium text-pochi-dark">
          Orden en la tienda
          <input name="sort_order" type="number" min={0} defaultValue={product?.sort_order ?? 0} className={inputClass} />
        </label>
        <label className="flex items-center gap-2 text-sm font-medium text-pochi-dark">
          <input name="active" type="checkbox" defaultChecked={product?.active ?? true} className="accent-pochi-orange w-4 h-4" />
          Visible en la tienda
        </label>
      </section>

      {/* IMAGEN */}
      <section className="bg-white rounded-2xl border border-pochi-border p-6 space-y-3">
        <h2 className="font-serif font-bold text-lg text-pochi-blue">Imágenes</h2>
        <ImageField defaultValue={[product?.image_url, ...(product?.gallery ?? [])]} onUploadingChange={setUploading} />
      </section>

      {/* VARIANTES */}
      <section className="bg-white rounded-2xl border border-pochi-border p-6 space-y-4">
        <div>
          <h2 className="font-serif font-bold text-lg text-pochi-blue">Formatos, precios y stock</h2>
          <p className="text-xs text-pochi-gray">
            El <strong>costo</strong> es opcional y solo lo ves tú: se usa para calcular la ganancia en el panel y el Excel.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[640px]">
            <thead className="text-left text-xs uppercase tracking-wider text-pochi-gray">
              <tr>
                <th className="py-2 pr-2">Formato</th>
                <th className="py-2 pr-2">Precio venta</th>
                <th className="py-2 pr-2">Costo</th>
                <th className="py-2 pr-2">Stock</th>
                <th className="py-2 pr-2">Activo</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {variants.map((v) => (
                <tr key={v._key} className={v._delete ? 'opacity-40' : ''}>
                  <td className="py-1.5 pr-2">
                    <input
                      value={v.label}
                      onChange={(e) => updateVariant(v._key, 'label', e.target.value)}
                      placeholder={type === 'cafe' ? '250g' : type === 'pack' ? 'Caja regalo' : 'Caja x5'}
                      className={cellInput}
                      disabled={v._delete}
                    />
                  </td>
                  <td className="py-1.5 pr-2">
                    <input type="number" min={0} value={v.price} onChange={(e) => updateVariant(v._key, 'price', e.target.value)} className={cellInput} disabled={v._delete} />
                  </td>
                  <td className="py-1.5 pr-2">
                    <input type="number" min={0} value={v.unit_cost} onChange={(e) => updateVariant(v._key, 'unit_cost', e.target.value)} placeholder="opcional" className={cellInput} disabled={v._delete} />
                  </td>
                  <td className="py-1.5 pr-2">
                    <input type="number" min={0} value={v.stock} onChange={(e) => updateVariant(v._key, 'stock', e.target.value)} className={cellInput} disabled={v._delete} />
                  </td>
                  <td className="py-1.5 pr-2 text-center">
                    <input type="checkbox" checked={v.active} onChange={(e) => updateVariant(v._key, 'active', e.target.checked)} className="accent-pochi-orange w-4 h-4" disabled={v._delete} />
                  </td>
                  <td className="py-1.5">
                    <button
                      type="button"
                      onClick={() => toggleDelete(v._key)}
                      aria-label={v._delete ? 'Deshacer eliminación' : 'Eliminar formato'}
                      className="text-pochi-gray hover:text-red-600"
                    >
                      {v._delete ? <Undo2 className="w-4 h-4" /> : <Trash2 className="w-4 h-4" />}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button type="button" onClick={addVariant} className="inline-flex items-center gap-1 text-sm font-semibold text-pochi-orange hover:text-pochi-orange-hover">
          <Plus className="w-4 h-4" /> Agregar formato
        </button>
      </section>

      <div className="flex items-center gap-4">
        <button
          type="submit"
          disabled={pending || uploading}
          className="inline-flex items-center gap-2 bg-pochi-orange hover:bg-pochi-orange-hover text-white font-semibold px-6 py-3 rounded-xl text-sm disabled:opacity-60"
        >
          {pending && <Loader2 className="w-4 h-4 animate-spin" />}
          Guardar producto
        </button>
        {state?.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
        {state?.ok && <p className="text-sm text-emerald-700">{state.message}</p>}
      </div>
    </form>
  );
}
