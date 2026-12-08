import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { requireAdmin } from '@/lib/auth';
import RecipeForm from '@/components/admin/RecipeForm';

export const metadata = { title: 'Editar receta' };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function EditRecipePage({ params, searchParams }) {
  const { supabase } = await requireAdmin();
  const { id } = await params;
  const { guardado } = await searchParams;

  let recipe = null;
  if (id !== 'nueva') {
    if (!UUID_RE.test(id)) notFound();
    const { data, error } = await supabase.from('recipes').select('*').eq('id', id).maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) notFound();
    recipe = data;
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <Link href="/admin/recetas" className="inline-flex items-center gap-1 text-sm font-semibold text-pochi-dark hover:text-pochi-orange">
        <ArrowLeft className="w-4 h-4" /> Volver a recetas
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-serif font-bold text-pochi-blue">{recipe ? recipe.name : 'Nueva receta'}</h1>
        {recipe?.active && (
          <Link
            href={`/recetas/${recipe.slug}`}
            target="_blank"
            className="inline-flex items-center gap-1 text-sm font-semibold text-pochi-orange hover:text-pochi-orange-hover"
          >
            Ver receta publicada <ExternalLink className="w-4 h-4" />
          </Link>
        )}
      </div>
      <RecipeForm key={recipe ? `${recipe.id}-${recipe.updated_at}` : 'nueva'} recipe={recipe} saved={guardado === '1'} />
    </div>
  );
}
