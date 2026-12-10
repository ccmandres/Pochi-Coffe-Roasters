'use client';

import { useActionState, useState } from 'react';
import { CheckCircle2, CircleAlert, Loader2 } from 'lucide-react';
import { saveRecipe } from '@/app/admin/actions';
import ImageField from '@/components/admin/ImageField';
import { getVideoEmbed } from '@/lib/video';

const inputClass =
  'mt-1 block w-full rounded-xl border border-pochi-border bg-white px-3 py-2 text-sm text-pochi-dark focus:outline-none focus:ring-2 focus:ring-pochi-orange';
const labelClass = 'block text-sm font-medium text-pochi-dark';

function VideoHint({ url }) {
  if (!url.trim()) {
    return <p className="text-xs text-pochi-gray">Sin video, la receta muestra el aviso “Video próximamente”.</p>;
  }
  const video = getVideoEmbed(url);
  if (!video) {
    return (
      <p className="text-xs text-red-700 flex items-center gap-1">
        <CircleAlert className="w-3.5 h-3.5" /> Pega el link completo (empieza con https://).
      </p>
    );
  }
  if (!video.embedUrl) {
    return (
      <p className="text-xs text-amber-800 flex items-center gap-1">
        <CircleAlert className="w-3.5 h-3.5" /> No se puede incrustar: se mostrará un botón “Ver el video”.
      </p>
    );
  }
  return (
    <p className="text-xs text-emerald-700 flex items-center gap-1">
      <CheckCircle2 className="w-3.5 h-3.5" /> Video de {video.provider}: se verá dentro de la receta.
    </p>
  );
}

export default function RecipeForm({ recipe, saved }) {
  const [state, formAction, pending] = useActionState(saveRecipe, saved ? { ok: true, message: 'Receta guardada.' } : null);
  const [uploading, setUploading] = useState(false);
  const [videoUrl, setVideoUrl] = useState(recipe?.video_url ?? '');

  return (
    <form action={formAction} className="space-y-6">
      <input type="hidden" name="id" value={recipe?.id ?? ''} />

      <section className="bg-white rounded-2xl border border-pochi-border p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
        <label className={labelClass}>
          Nombre del método
          <input name="name" required defaultValue={recipe?.name} placeholder="V60" className={inputClass} />
        </label>
        <label className={labelClass}>
          Descripción corta (tarjeta)
          <input name="summary" defaultValue={recipe?.summary ?? ''} placeholder="Filtrado de cuerpo ligero y acidez brillante." className={inputClass} />
        </label>
        <label className={`${labelClass} md:col-span-2`}>
          Introducción
          <textarea name="intro" rows={3} defaultValue={recipe?.intro ?? ''} className={inputClass} />
        </label>
        <label className={labelClass}>
          Proporción
          <input name="ratio" defaultValue={recipe?.ratio ?? ''} placeholder="15g café / 250ml agua" className={inputClass} />
        </label>
        <label className={labelClass}>
          Molienda
          <input name="grind" defaultValue={recipe?.grind ?? ''} placeholder="Media fina" className={inputClass} />
        </label>
        <label className={labelClass}>
          Tiempo
          <input name="brew_time" defaultValue={recipe?.brew_time ?? ''} placeholder="2:30 – 3:00 min" className={inputClass} />
        </label>
        <label className={labelClass}>
          Temperatura del agua
          <input name="water_temp" defaultValue={recipe?.water_temp ?? ''} placeholder="92 – 94 °C" className={inputClass} />
        </label>
      </section>

      {/* VIDEO */}
      <section className="bg-white rounded-2xl border border-pochi-border p-6 space-y-2">
        <h2 className="font-serif font-bold text-lg text-pochi-blue">Video</h2>
        <p className="text-xs text-pochi-gray">
          Pega el link de tu video publicado en YouTube (también Shorts), Instagram (reel o post), TikTok o Vimeo.
        </p>
        <input
          name="video_url"
          type="url"
          value={videoUrl}
          onChange={(e) => setVideoUrl(e.target.value)}
          placeholder="https://www.instagram.com/reel/…"
          className={inputClass}
        />
        <VideoHint url={videoUrl} />
      </section>

      {/* EXPLICACIÓN */}
      <section className="bg-white rounded-2xl border border-pochi-border p-6 space-y-4">
        <div>
          <h2 className="font-serif font-bold text-lg text-pochi-blue">Explicación escrita</h2>
          <p className="text-xs text-pochi-gray">Escribe un elemento por línea.</p>
        </div>
        <label className={labelClass}>
          Lo que necesitas
          <textarea name="equipment" rows={5} defaultValue={recipe?.equipment?.join('\n') ?? ''} className={inputClass} />
        </label>
        <label className={labelClass}>
          Pasos de preparación (uno por línea, en orden)
          <textarea name="steps" rows={9} defaultValue={recipe?.steps?.join('\n') ?? ''} className={inputClass} />
        </label>
        <label className={labelClass}>
          Recomendaciones para tomarlo
          <textarea name="serving_tips" rows={5} defaultValue={recipe?.serving_tips?.join('\n') ?? ''} className={inputClass} />
        </label>
      </section>

      {/* IMAGEN Y PUBLICACIÓN */}
      <section className="bg-white rounded-2xl border border-pochi-border p-6 space-y-4">
        <h2 className="font-serif font-bold text-lg text-pochi-blue">Imágenes y publicación</h2>
        <ImageField defaultValue={[recipe?.image_url, ...(recipe?.gallery ?? [])]} onUploadingChange={setUploading} />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className={labelClass}>
            Slug (URL)
            <input name="slug" defaultValue={recipe?.slug ?? ''} placeholder="se genera desde el nombre" className={inputClass} />
          </label>
          <label className={labelClass}>
            Orden
            <input name="sort_order" type="number" min={0} defaultValue={recipe?.sort_order ?? 0} className={inputClass} />
          </label>
        </div>
        <label className="flex items-center gap-2 text-sm font-medium text-pochi-dark">
          <input name="active" type="checkbox" defaultChecked={recipe?.active ?? true} className="accent-pochi-orange w-4 h-4" />
          Visible en la página (en la portada se muestran las 4 primeras)
        </label>
      </section>

      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={pending || uploading}
          className="inline-flex items-center gap-2 bg-pochi-orange hover:bg-pochi-orange-hover text-white font-semibold px-6 py-3 rounded-xl text-sm disabled:opacity-60"
        >
          {pending && <Loader2 className="w-4 h-4 animate-spin" />}
          Guardar receta
        </button>
        {state?.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
        {state?.ok && <p className="text-sm text-emerald-700">{state.message}</p>}
      </div>
    </form>
  );
}
