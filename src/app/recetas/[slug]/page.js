import { Suspense } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight, Check, Clock, Coffee, CupSoda, Droplets, Scale, Thermometer } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ImageGallery from '@/components/ImageGallery';
import RecipeVideo from '@/components/recipes/RecipeVideo';
import { getRecipeBySlug, getRecipeSlugs } from '@/lib/catalog';

export async function generateStaticParams() {
  const slugs = await getRecipeSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const recipe = await getRecipeBySlug(slug);
  if (!recipe) return { title: 'Receta no encontrada' };
  return {
    title: `Cómo preparar café en ${recipe.name}`,
    description: recipe.summary ?? recipe.intro ?? undefined,
  };
}

async function RecipeDetails({ params }) {
  const { slug } = await params;
  const recipe = await getRecipeBySlug(slug);
  if (!recipe) notFound();

  const stats = [
    { label: 'Proporción', value: recipe.ratio, icon: Scale },
    { label: 'Molienda', value: recipe.grind, icon: Coffee },
    { label: 'Tiempo', value: recipe.brew_time, icon: Clock },
    { label: 'Temperatura', value: recipe.water_temp, icon: Thermometer },
  ].filter((s) => s.value);

  return (
    <>
      {/* PORTADA */}
      <section className="bg-pochi-blue text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-16">
          <Link
            href="/recetas"
            className="inline-flex items-center gap-1 text-sm font-semibold text-gray-300 hover:text-pochi-orange mb-8"
          >
            <ArrowLeft className="w-4 h-4" />
            Todas las recetas
          </Link>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
            <div className="space-y-5">
              <span className="text-xs font-bold tracking-widest text-pochi-orange uppercase">Receta</span>
              <h1 className="text-4xl md:text-5xl font-serif font-bold">{recipe.name}</h1>
              {recipe.summary && <p className="text-lg text-gray-300">{recipe.summary}</p>}
              {recipe.intro && <p className="text-sm text-gray-300 leading-relaxed">{recipe.intro}</p>}
            </div>
            {recipe.image_url && (
              <ImageGallery
                images={[recipe.image_url, ...(recipe.gallery ?? [])]}
                alt={recipe.name}
                aspect="aspect-4/3"
                dark
                autoPlay={5000}
                thumbnails={false}
              />
            )}
          </div>

          {stats.length > 0 && (
            <dl className="mt-10 grid grid-cols-2 md:grid-cols-4 gap-3">
              {stats.map((s) => (
                <div key={s.label} className="rounded-xl bg-white/5 border border-white/10 px-4 py-3 flex items-start gap-3">
                  <s.icon className="w-5 h-5 text-pochi-orange shrink-0 mt-0.5" />
                  <div>
                    <dt className="text-[11px] uppercase tracking-wider text-gray-400">{s.label}</dt>
                    <dd className="font-semibold">{s.value}</dd>
                  </div>
                </div>
              ))}
            </dl>
          )}
        </div>
      </section>

      {/* VIDEO */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
        <h2 className="text-2xl md:text-3xl font-serif font-bold text-pochi-blue mb-6 text-center">Míralo paso a paso</h2>
        <RecipeVideo url={recipe.video_url} title={recipe.name} />
      </section>

      {/* EXPLICACIÓN ESCRITA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12 md:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {recipe.equipment?.length > 0 && (
            <aside className="bg-white rounded-2xl border border-pochi-border p-6 h-fit">
              <h2 className="text-xl font-serif font-bold text-pochi-blue mb-4">Lo que necesitas</h2>
              <ul className="space-y-2.5 text-sm text-pochi-dark">
                {recipe.equipment.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-pochi-orange shrink-0 mt-0.5" />
                    {item}
                  </li>
                ))}
              </ul>
            </aside>
          )}

          {recipe.steps?.length > 0 && (
            <div className={recipe.equipment?.length > 0 ? 'lg:col-span-2' : 'lg:col-span-3'}>
              <h2 className="text-2xl font-serif font-bold text-pochi-blue mb-6">Preparación</h2>
              <ol className="space-y-4">
                {recipe.steps.map((step, i) => (
                  <li key={i} className="flex gap-4 bg-white rounded-2xl border border-pochi-border p-5">
                    <span className="w-8 h-8 rounded-full bg-pochi-orange text-white font-bold text-sm flex items-center justify-center shrink-0">
                      {i + 1}
                    </span>
                    <p className="text-sm text-pochi-dark leading-relaxed pt-1">{step}</p>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      </section>

      {/* RECOMENDACIONES PARA TOMARLO */}
      {recipe.serving_tips?.length > 0 && (
        <section className="bg-white border-y border-pochi-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
            <div className="flex items-center gap-2 text-pochi-orange font-semibold text-xs uppercase tracking-widest mb-1">
              <CupSoda className="w-4 h-4" />
              <span>Recomendaciones</span>
            </div>
            <h2 className="text-2xl md:text-3xl font-serif font-bold text-pochi-blue mb-8">Cómo disfrutarlo</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {recipe.serving_tips.map((tip) => (
                <div key={tip} className="rounded-2xl bg-pochi-cream border border-pochi-border p-5">
                  <Droplets className="w-5 h-5 text-pochi-orange mb-3" />
                  <p className="text-sm text-pochi-dark leading-relaxed">{tip}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* LLAMADO A COMPRAR */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
        <div className="rounded-2xl bg-pochi-blue text-white p-8 md:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h2 className="text-2xl font-serif font-bold">¿Te falta café?</h2>
            <p className="text-sm text-gray-300 mt-1">
              Elige tu café en grano o pídelo molido para {recipe.name}.
            </p>
          </div>
          <Link
            href="/tienda?tipo=cafe"
            className="inline-flex items-center justify-center gap-2 bg-pochi-orange hover:bg-pochi-orange-hover text-white font-semibold px-6 py-3.5 rounded-full text-sm shrink-0"
          >
            Ver cafés
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </>
  );
}

function RecipeSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="bg-pochi-blue h-96" />
      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="aspect-video rounded-2xl bg-white border border-pochi-border" />
      </div>
    </div>
  );
}

export default function RecipePage({ params }) {
  return (
    <main className="min-h-screen bg-pochi-cream font-sans">
      <Header />
      <Suspense fallback={<RecipeSkeleton />}>
        <RecipeDetails params={params} />
      </Suspense>
      <Footer />
    </main>
  );
}
