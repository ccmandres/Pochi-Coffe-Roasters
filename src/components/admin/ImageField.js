'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight, ImagePlus, Link2, Loader2, Star, X } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

export const MAX_IMAGES = 12;
const MAX_SIZE_MB = 8;

const inputClass =
  'block w-full rounded-xl border border-pochi-border bg-white px-3 py-2 text-sm text-pochi-dark focus:outline-none focus:ring-2 focus:ring-pochi-orange';

// Varias imágenes: se suben al bucket público de Storage y se envían como inputs `images` (en orden).
// La primera es la portada (la que se ve en tarjetas y listados).
export default function ImageField({ defaultValue = [], onUploadingChange, max = MAX_IMAGES }) {
  const [images, setImages] = useState(() => (Array.isArray(defaultValue) ? defaultValue : [defaultValue]).filter(Boolean));
  const [uploading, setUploading] = useState(0);
  const [error, setError] = useState('');
  const [urlDraft, setUrlDraft] = useState('');

  function setBusy(count) {
    setUploading(count);
    onUploadingChange?.(count > 0);
  }

  async function handleUpload(event) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (!files.length) return;
    setError('');
    const room = max - images.length;
    if (room <= 0) return setError(`Máximo ${max} imágenes.`);
    const accepted = files.slice(0, room).filter((f) => f.size <= MAX_SIZE_MB * 1024 * 1024);
    const problems = [];
    if (files.length > room) problems.push(`solo se agregaron ${room} (máximo ${max})`);
    if (accepted.length < Math.min(files.length, room)) problems.push(`las imágenes de más de ${MAX_SIZE_MB} MB se omitieron`);

    setBusy(accepted.length);
    const supabase = createClient();
    const results = await Promise.all(
      accepted.map(async (file) => {
        const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
        const path = `${crypto.randomUUID()}.${ext}`;
        const { error: upError } = await supabase.storage.from('product-images').upload(path, file, {
          cacheControl: '31536000',
          contentType: file.type,
        });
        if (upError) {
          problems.push(`${file.name}: ${upError.message}`);
          return null;
        }
        return supabase.storage.from('product-images').getPublicUrl(path).data.publicUrl;
      })
    );
    setImages((prev) => [...prev, ...results.filter(Boolean)].slice(0, max));
    if (problems.length) setError(`Atención: ${problems.join('; ')}.`);
    setBusy(0);
  }

  function addUrl() {
    const url = urlDraft.trim();
    if (!/^https?:\/\//i.test(url)) return setError('La URL debe empezar con https://');
    if (images.includes(url)) return setError('Esa imagen ya está agregada.');
    if (images.length >= max) return setError(`Máximo ${max} imágenes.`);
    setImages((prev) => [...prev, url]);
    setUrlDraft('');
    setError('');
  }

  const move = (from, to) =>
    setImages((prev) => {
      const next = [...prev];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });
  const remove = (index) => setImages((prev) => prev.filter((_, i) => i !== index));

  return (
    <div className="space-y-3">
      {images.map((url) => (
        <input key={url} type="hidden" name="images" value={url} />
      ))}

      <ul className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-3">
        {images.map((url, i) => (
          <li
            key={url}
            className={`relative aspect-square rounded-xl overflow-hidden bg-pochi-cream border-2 ${
              i === 0 ? 'border-pochi-orange' : 'border-pochi-border'
            }`}
          >
            <img src={url} alt={`Imagen ${i + 1}`} className="w-full h-full object-cover" />
            {i === 0 && (
              <span className="absolute top-1 left-1 bg-pochi-orange text-white text-[10px] font-bold px-1.5 py-0.5 rounded">
                Portada
              </span>
            )}
            <button
              type="button"
              onClick={() => remove(i)}
              aria-label={`Quitar imagen ${i + 1}`}
              className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/60 hover:bg-red-700 text-white flex items-center justify-center"
            >
              <X className="w-3.5 h-3.5" />
            </button>
            <div className="absolute bottom-1 inset-x-1 flex justify-between">
              <button
                type="button"
                onClick={() => move(i, i - 1)}
                disabled={i === 0}
                aria-label="Mover a la izquierda"
                className="w-6 h-6 rounded-full bg-black/60 text-white flex items-center justify-center disabled:invisible"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              {i !== 0 && (
                <button
                  type="button"
                  onClick={() => move(i, 0)}
                  title="Usar como portada"
                  aria-label="Usar como portada"
                  className="w-6 h-6 rounded-full bg-black/60 hover:bg-pochi-orange text-white flex items-center justify-center"
                >
                  <Star className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => move(i, i + 1)}
                disabled={i === images.length - 1}
                aria-label="Mover a la derecha"
                className="w-6 h-6 rounded-full bg-black/60 text-white flex items-center justify-center disabled:invisible"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </li>
        ))}

        {images.length < max && (
          <li>
            <label className="aspect-square rounded-xl border-2 border-dashed border-pochi-border hover:border-pochi-orange bg-white flex flex-col items-center justify-center gap-1 cursor-pointer text-pochi-gray hover:text-pochi-orange text-xs font-semibold text-center px-2">
              {uploading ? <Loader2 className="w-6 h-6 animate-spin" /> : <ImagePlus className="w-6 h-6" />}
              {uploading ? `Subiendo ${uploading}…` : 'Subir imágenes'}
              <input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,image/avif"
                onChange={handleUpload}
                disabled={uploading > 0}
                className="sr-only"
              />
            </label>
          </li>
        )}
      </ul>

      <div className="flex gap-2 max-w-xl">
        <div className="relative flex-1">
          <Link2 className="w-4 h-4 text-pochi-gray absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={urlDraft}
            onChange={(e) => setUrlDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addUrl();
              }
            }}
            placeholder="o pega la URL de una imagen"
            className={`${inputClass} pl-9`}
          />
        </div>
        <button
          type="button"
          onClick={addUrl}
          className="px-4 rounded-xl border border-pochi-border text-sm font-semibold text-pochi-dark hover:border-pochi-orange"
        >
          Agregar
        </button>
      </div>

      <p className="text-xs text-pochi-gray">
        Puedes elegir varias a la vez (hasta {max}, {MAX_SIZE_MB} MB c/u). La marcada como <strong>Portada</strong> se ve en
        tarjetas y listados; usa las flechas o la estrella para ordenarlas.
      </p>
      {error && <p className="text-sm text-red-700">{error}</p>}
    </div>
  );
}
