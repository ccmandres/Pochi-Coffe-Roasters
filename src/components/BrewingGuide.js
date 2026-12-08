import Link from 'next/link';
import { ArrowRight, Flame } from 'lucide-react';
import RecipeCard from '@/components/recipes/RecipeCard';

// Recetas desde Supabase (editables en /admin/recetas). Cada una abre en pestaña nueva.
export default function BrewingGuide({ recipes = [] }) {
  if (recipes.length === 0) return null;

  return (
    <section id="preparacion" className="bg-pochi-blue text-white py-16 md:py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* ENCABEZADO DE SECCIÓN */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12">
          <div>
            <div className="flex items-center gap-2 text-pochi-orange font-semibold text-xs uppercase tracking-widest mb-1">
              <Flame className="w-4 h-4" />
              <span>Disfrútalo a tu manera</span>
            </div>
            <h2 className="text-3xl md:text-4xl font-serif font-bold">
              Cómo preparar
            </h2>
            <p className="text-sm md:text-base text-gray-300 mt-2">
              Recetas simples, con video, para sacar lo mejor de cada café.
            </p>
          </div>

          <Link
            href="/recetas"
            className="inline-flex items-center gap-1 text-sm font-semibold text-white hover:text-pochi-orange transition-colors mt-4 md:mt-0"
          >
            Ver todas las recetas
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* GRID DE MÉTODOS DE EXTRACCIÓN */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {recipes.slice(0, 4).map((recipe) => (
            <RecipeCard key={recipe.id} recipe={recipe} newTab />
          ))}
        </div>

      </div>
    </section>
  );
}
