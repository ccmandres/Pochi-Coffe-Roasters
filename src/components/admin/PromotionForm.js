'use client';

import { useActionState, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { savePromotion } from '@/app/admin/actions';
import ImageField from '@/components/admin/ImageField';
import { PROMO_COLORS, discountedPrice, toChileDateInput } from '@/lib/promotions';
import { formatCLP } from '@/lib/format';

const inputClass =
  'mt-1 block w-full rounded-xl border border-pochi-border bg-white px-3 py-2 text-sm text-pochi-dark focus:outline-none focus:ring-2 focus:ring-pochi-orange';
const labelClass = 'block text-sm font-medium text-pochi-dark';
const sectionClass = 'bg-white rounded-2xl border border-pochi-border p-6 space-y-4';
const gridSectionClass = 'bg-white rounded-2xl border border-pochi-border p-6 grid grid-cols-1 md:grid-cols-2 gap-4';

export default function PromotionForm({ promotion, products = [], saved }) {
  const [state, formAction, pending] = useActionState(
    savePromotion,
    saved ? { ok: true, message: 'Promoción guardada.' } : null
  );
  const [uploading, setUploading] = useState(false);
  const [color, setColor] = useState(promotion?.accent_color ?? '#B91C1C');
  const [scope, setScope] = useState(promotion?.discount_scope ?? 'none');
  const [percent, setPercent] = useState(promotion?.discount_percent ?? 10);
  const [freeShipping, setFreeShipping] = useState(promotion ? promotion.free_shipping_min != null : false);
  const selected = new Set(promotion?.product_ids ?? []);
  const discountable = products.filter((p) => p.type !== 'pack');

  return (
    <form action={formAction} className="space-y-6">
      <input type="hidden" name="id" value={promotion?.id ?? ''} />

      {/* DATOS */}
      <section className={gridSectionClass}>
        <label className={labelClass}>
          Nombre interno
          <input name="name" required defaultValue={promotion?.name} placeholder="Navidad 2026" className={inputClass} />
        </label>
        <label className={labelClass}>
          Etiqueta en productos
          <input
            name="badge_label"
            maxLength={30}
            defaultValue={promotion?.badge_label ?? ''}
            placeholder="Navidad"
            className={inputClass}
          />
        </label>
        <label className={labelClass}>
          Fecha de inicio
          <input name="start_date" type="date" required defaultValue={toChileDateInput(promotion?.starts_at)} className={inputClass} />
        </label>
        <label className={labelClass}>
          Fecha de término (incluida)
          <input name="end_date" type="date" required defaultValue={toChileDateInput(promotion?.ends_at)} className={inputClass} />
        </label>
        <p className="md:col-span-2 text-xs text-pochi-gray">
          La promoción se activa sola a las 00:00 del inicio y se apaga a las 23:59 del término (hora de Chile).
        </p>
      </section>

      {/* BANNER */}
      <section className={sectionClass}>
        <h2 className="font-serif font-bold text-lg text-pochi-blue">Banner en la página</h2>
        <label className={labelClass}>
          Título
          <input
            name="headline"
            maxLength={120}
            defaultValue={promotion?.headline ?? ''}
            placeholder="Regala café de especialidad esta Navidad"
            className={inputClass}
          />
        </label>
        <label className={labelClass}>
          Texto
          <textarea name="description" rows={2} maxLength={400} defaultValue={promotion?.description ?? ''} className={inputClass} />
        </label>
        <div>
          <p className={labelClass}>Color de la campaña</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {PROMO_COLORS.map((c) => (
              <button
                key={c.value}
                type="button"
                onClick={() => setColor(c.value)}
                className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold ${
                  color.toLowerCase() === c.value.toLowerCase() ? 'border-pochi-dark ring-2 ring-pochi-dark/20' : 'border-pochi-border'
                }`}
              >
                <span className="w-4 h-4 rounded-full" style={{ backgroundColor: c.value }} />
                {c.label}
              </button>
            ))}
            <label className="flex items-center gap-2 text-xs text-pochi-gray">
              Otro
              <input
                type="color"
                name="accent_color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="w-9 h-9 rounded-lg border border-pochi-border bg-white"
              />
            </label>
          </div>
        </div>
        <div>
          <p className={`${labelClass} mb-2`}>Imágenes de la campaña (opcional: se muestran rotando en el banner)</p>
          <ImageField defaultValue={[promotion?.image_url, ...(promotion?.gallery ?? [])]} onUploadingChange={setUploading} />
        </div>
      </section>

      {/* DESCUENTO */}
      <section className={sectionClass}>
        <h2 className="font-serif font-bold text-lg text-pochi-blue">Descuento</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {[
            { value: 'none', label: 'Sin descuento', note: 'Solo banner, packs o envío' },
            { value: 'all', label: 'Todo el catálogo', note: 'Cafés y drip bags (no packs)' },
            { value: 'selected', label: 'Productos elegidos', note: 'Marca cuáles abajo' },
          ].map((opt) => (
            <label
              key={opt.value}
              className={`rounded-xl border px-4 py-3 cursor-pointer text-sm ${
                scope === opt.value ? 'border-pochi-orange bg-orange-50' : 'border-pochi-border'
              }`}
            >
              <input
                type="radio"
                name="discount_scope"
                value={opt.value}
                checked={scope === opt.value}
                onChange={() => setScope(opt.value)}
                className="accent-pochi-orange mr-2"
              />
              <span className="font-semibold text-pochi-dark">{opt.label}</span>
              <span className="block text-xs text-pochi-gray mt-0.5">{opt.note}</span>
            </label>
          ))}
        </div>

        {scope !== 'none' && (
          <>
            <label className={`${labelClass} max-w-xs`}>
              Porcentaje de descuento
              <div className="mt-1 flex items-center gap-2">
                <input
                  name="discount_percent"
                  type="number"
                  min={1}
                  max={90}
                  value={percent}
                  onChange={(e) => setPercent(e.target.value)}
                  className={inputClass.replace('mt-1 ', '')}
                />
                <span className="text-pochi-gray">%</span>
              </div>
              <span className="block text-xs font-normal text-pochi-gray mt-1">
                Ejemplo: {formatCLP(12000)} → {formatCLP(discountedPrice(12000, Number(percent) || 0))} (se redondea a la decena)
              </span>
            </label>

            {scope === 'selected' && (
              <fieldset className="rounded-xl border border-pochi-border p-4">
                <legend className="text-sm font-medium text-pochi-dark px-1">Productos con descuento</legend>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {discountable.map((p) => (
                    <label key={p.id} className="flex items-center gap-2 text-sm text-pochi-dark">
                      <input
                        type="checkbox"
                        name="product_ids"
                        value={p.id}
                        defaultChecked={selected.has(p.id)}
                        className="accent-pochi-orange w-4 h-4"
                      />
                      {p.name}
                      <span className="text-xs text-pochi-gray">({p.type === 'cafe' ? 'café' : 'drip bag'})</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
          </>
        )}
      </section>

      {/* DESPACHO */}
      <section className={sectionClass}>
        <h2 className="font-serif font-bold text-lg text-pochi-blue">Despacho</h2>
        <label className="flex items-center gap-2 text-sm font-medium text-pochi-dark">
          <input
            type="checkbox"
            name="free_shipping"
            checked={freeShipping}
            onChange={(e) => setFreeShipping(e.target.checked)}
            className="accent-pochi-orange w-4 h-4"
          />
          Despacho gratis desde un monto
        </label>
        {freeShipping && (
          <label className={`${labelClass} max-w-xs`}>
            Compra mínima (en productos, con descuento)
            <input
              name="free_shipping_min"
              type="number"
              min={0}
              step={1000}
              defaultValue={promotion?.free_shipping_min ?? 40000}
              className={inputClass}
            />
            <span className="block text-xs font-normal text-pochi-gray mt-1">Usa 0 para despacho gratis en todas las compras.</span>
          </label>
        )}
        <label className={labelClass}>
          Aviso de despacho (opcional)
          <input
            name="shipping_notice"
            maxLength={160}
            defaultValue={promotion?.shipping_notice ?? ''}
            placeholder="Pide antes del 20 de diciembre para recibirlo antes de Navidad."
            className={inputClass}
          />
        </label>
      </section>

      {/* PUBLICACIÓN */}
      <section className={gridSectionClass}>
        <label className={labelClass}>
          Slug (URL)
          <input name="slug" defaultValue={promotion?.slug ?? ''} placeholder="se genera desde el nombre" className={inputClass} />
        </label>
        <label className={labelClass}>
          Orden (si hay varias a la vez)
          <input name="sort_order" type="number" min={0} defaultValue={promotion?.sort_order ?? 0} className={inputClass} />
        </label>
        <label className="flex items-center gap-2 text-sm font-medium text-pochi-dark md:col-span-2">
          <input name="active" type="checkbox" defaultChecked={promotion?.active ?? true} className="accent-pochi-orange w-4 h-4" />
          Activada (desmárcala para pausarla aunque esté dentro de sus fechas)
        </label>
      </section>

      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={pending || uploading}
          className="inline-flex items-center gap-2 bg-pochi-orange hover:bg-pochi-orange-hover text-white font-semibold px-6 py-3 rounded-xl text-sm disabled:opacity-60"
        >
          {pending && <Loader2 className="w-4 h-4 animate-spin" />}
          Guardar promoción
        </button>
        {state?.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
        {state?.ok && <p className="text-sm text-emerald-700">{state.message}</p>}
      </div>
    </form>
  );
}
