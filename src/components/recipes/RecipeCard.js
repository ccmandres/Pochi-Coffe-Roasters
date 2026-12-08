import Link from 'next/link';
import { ArrowRight, ArrowUpRight, PlayCircle } from 'lucide-react';

// Tarjeta de receta (fondo azul). Con newTab abre la receta en una pestaña nueva.
export default function RecipeCard({ recipe, newTab = false }) {
  return (
    <Link
      href={`/recetas/${recipe.slug}`}
      {...(newTab ? { target: '_blank', rel: 'noopener' } : {})}
      className="bg-white/5 border border-white/10 rounded-2xl p-4 flex flex-col justify-between hover:border-pochi-orange/50 transition-all group focus:outline-none focus-visible:ring-2 focus-visible:ring-pochi-orange"
    >
      <div>
        <div className="relative w-full aspect-4/3 rounded-xl overflow-hidden mb-4 bg-pochi-dark">
          {recipe.image_url && (
            <img
              src={recipe.image_url}
              alt={recipe.name}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 opacity-90"
            />
          )}
          {recipe.video_url && (
            <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full bg-pochi-blue/80 px-2.5 py-1 text-[11px] font-semibold text-white">
              <PlayCircle className="w-3.5 h-3.5 text-pochi-orange" />
              Con video
            </span>
          )}
        </div>

        <h3 className="text-lg font-serif font-bold text-white mb-1 flex items-center justify-between">
          {recipe.name}
          <ArrowRight className="w-4 h-4 text-pochi-orange opacity-0 group-hover:opacity-100 transition-opacity" />
        </h3>

        {recipe.summary && <p className="text-xs text-gray-300 mb-3">{recipe.summary}</p>}
      </div>

      <div className="pt-3 border-t border-white/10 space-y-1 text-[11px] text-gray-400">
        {recipe.ratio && (
          <div className="flex justify-between gap-2">
            <span>Proporción:</span>
            <span className="text-white font-medium text-right">{recipe.ratio}</span>
          </div>
        )}
        {recipe.grind && (
          <div className="flex justify-between gap-2">
            <span>Molienda:</span>
            <span className="text-white font-medium text-right">{recipe.grind}</span>
          </div>
        )}
        <p className="pt-2 text-pochi-orange font-semibold inline-flex items-center gap-1 group-hover:underline">
          Ver receta
          {newTab && <ArrowUpRight className="w-3.5 h-3.5" aria-label="(se abre en una pestaña nueva)" />}
        </p>
      </div>
    </Link>
  );
}
