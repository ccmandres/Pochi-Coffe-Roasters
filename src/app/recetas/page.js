import { Flame } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import RecipeCard from '@/components/recipes/RecipeCard';
import { getRecipes } from '@/lib/catalog';

export const metadata = {
  title: 'Recetas de preparación',
  description: 'Aprende a preparar café de especialidad en V60, prensa francesa, cafetera italiana y espresso, con video paso a paso.',
};

export default async function RecipesPage() {
  const recipes = await getRecipes();

  return (
    <main className="min-h-screen bg-pochi-blue font-sans">
      <Header />
      <section className="text-white max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-20">
        <div className="mb-12">
          <div className="flex items-center gap-2 text-pochi-orange font-semibold text-xs uppercase tracking-widest mb-1">
            <Flame className="w-4 h-4" />
            <span>Disfrútalo a tu manera</span>
          </div>
          <h1 className="text-4xl md:text-5xl font-serif font-bold">Recetas de preparación</h1>
          <p className="text-sm md:text-base text-gray-300 mt-3 max-w-2xl">
            Elige tu método y sigue el paso a paso, en video y por escrito, con nuestras recomendaciones para disfrutar cada taza.
          </p>
        </div>

        {recipes.length === 0 ? (
          <p className="text-gray-300">Pronto publicaremos nuestras recetas.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {recipes.map((recipe) => (
              <RecipeCard key={recipe.id} recipe={recipe} />
            ))}
          </div>
        )}
      </section>
      <Footer />
    </main>
  );
}
